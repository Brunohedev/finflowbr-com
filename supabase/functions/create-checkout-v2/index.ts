import { z } from "npm:zod@3.23.8";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { type ActivationOutcome, activateFromSession, releaseExpiredSession } from "../_shared/activation.ts";
import { accessCountry } from "../_shared/accessCountry.ts";
import {
  findOrCreateCustomer, getAdminClient, getPlanPrice, getStripe, listCustomerSubscriptions, syncSubscription,
} from "../_shared/stripeProduction.ts";
import { BillingDisabledError, getBillingCapabilities, runWithBillingCapability } from "../_shared/billingRollout.ts";
import {
  TERMS_VERSION, TRIAL_SECONDS, checkoutNotice, holdsLiveSubscription, isCountry, renderTerms, storedCurrency,
} from "../_shared/subscriptionState.ts";

const Body = z.object({
  plan: z.enum(["mensal", "semestral", "anual"]),
  terms_version: z.string().min(1).max(40).optional(),
  locale: z.enum(["pt", "en", "es"]).optional(),
  trial_seconds: z.union([z.literal(0), z.literal(TRIAL_SECONDS)]).optional(),
  request_id: z.string().uuid().optional(),
  skip_trial: z.boolean().optional(),
});
const ConsentBody = z.object({
  terms_version: z.string().min(1).max(40),
  locale: z.enum(["pt", "en", "es"]),
  trial_seconds: z.union([z.literal(0), z.literal(TRIAL_SECONDS)]),
});
const IN_FLIGHT_MS = 2 * 60 * 1000;
const ALLOWED_ORIGINS = new Set([
  "https://finflowbr.com",
  "https://www.finflowbr.com",
  "https://finflowbr-com.lovable.app",
  "https://id-preview--a430a672-fa77-4f52-86c7-0a9f9b29c73c.lovable.app",
  "https://a430a672-fa77-4f52-86c7-0a9f9b29c73c.lovableproject.com",
  "http://localhost:8080",
]);

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const stopCode = (outcome: ActivationOutcome): string =>
  outcome === "activated" ? "already_subscribed"
    : outcome === "ignored" || outcome === "not_complete" || outcome === "in_progress" ? "activation_pending"
    : outcome;

async function handleCheckout(req: Request): Promise<Response> {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const raw = await req.json().catch(() => null);
  const parsed = Body.safeParse(raw);
  if (!parsed.success) return json({ error: "Invalid request", code: "INVALID_REQUEST" }, 400);

  const origin = req.headers.get("origin") ?? "";
  if (!ALLOWED_ORIGINS.has(origin)) return json({ error: "Invalid origin", code: "INVALID_ORIGIN" }, 400);

  const admin = getAdminClient();
  const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
  const { data: userData, error: userError } = await admin.auth.getUser(token);
  const user = userData?.user;
  if (userError || !user?.email) return json({ error: "Sign in to subscribe", code: "UNAUTHORIZED" }, 401);

  // 1. Stored billing country decides currency; never trusted from client body.
  const { data: region, error: regionError } = await admin.from("billing_regions")
    .select("country, currency, activation_session_id, activation_review_at")
    .eq("user_id", user.id).maybeSingle();
  if (regionError) throw regionError;
  if (!region || !isCountry(region.country)) return json({ url: null, code: "region_required" });
  if (region.activation_review_at) return json({ url: null, code: "under_review" });
  const currency = storedCurrency(region.currency);

  // 1b. Reais require an access from Brazil at card time; dollars need no geo check.
  if (region.country === "BR" && (await accessCountry(req)) !== "BR") {
    return json({ url: null, code: "location_required" });
  }

  // 2. Explicit acceptance of current terms is mandatory before opening the card screen.
  const consent = ConsentBody.safeParse(raw);
  if (!consent.success) return json({ url: null, code: "consent_required", terms_version: TERMS_VERSION });
  if (consent.data.terms_version !== TERMS_VERSION) {
    return json({ url: null, code: "terms_outdated", terms_version: TERMS_VERSION });
  }

  const stripe = getStripe();
  const plan = parsed.data.plan;
  const skipTrial = parsed.data.skip_trial === true;
  const price = await getPlanPrice(stripe, plan, currency);

  // 3. Settle any earlier card-setup checkout first.
  if (region.activation_session_id) {
    const previous = await stripe.checkout.sessions.retrieve(region.activation_session_id);
    if (previous.status === "complete") {
      const outcome = await activateFromSession(stripe, admin, previous.id);
      return json({ url: null, code: stopCode(outcome) });
    }
    if (previous.status === "open") await stripe.checkout.sessions.expire(previous.id);
    await releaseExpiredSession(stripe, admin, previous.id);
  }

  // 4. One live subscription per user across any currency (DB + Stripe).
  const { data: existing, error: existingError } = await admin.from("subscriptions")
    .select("status").eq("user_id", user.id);
  if (existingError) throw existingError;
  if ((existing ?? []).some((subscription) => holdsLiveSubscription(subscription.status))) {
    return json({ url: null, code: "already_subscribed", trial: false });
  }
  const customerId = await findOrCreateCustomer(stripe, admin, { id: user.id, email: user.email });
  const inStripe = (await listCustomerSubscriptions(stripe, customerId))
    .filter((subscription) => holdsLiveSubscription(subscription.status));
  if (inStripe.length > 0) {
    for (const subscription of inStripe) await syncSubscription(stripe, admin, subscription.id);
    return json({ url: null, code: "already_subscribed", trial: false });
  }

  let trial = false;
  let reservationId: string | null = null;
  let generation: number | null = null;
  let ownsReservation = false;
  const releaseOwnGrant = async () => {
    if (!ownsReservation || !reservationId || !generation) return;
    await admin.from("trial_reservations")
      .update({ status: "released", released_at: new Date().toISOString() })
      .eq("id", reservationId).eq("generation", generation).eq("status", "reserved")
      .is("checkout_session_id", null);
    ownsReservation = false;
  };

  if (!skipTrial) {
    const { data: reservation, error: reserveError } = await admin.rpc("reserve_trial", {
      _user_id: user.id,
      _email: user.email,
    });
    if (reserveError) throw reserveError;

    const decision = reservation?.decision;
    if (!["granted", "own_pending", "used"].includes(decision)) throw new Error("Invalid reservation decision");

    trial = decision !== "used";
    reservationId = trial ? reservation.reservation_id : null;
    generation = trial ? reservation.generation : null;
    ownsReservation = decision === "granted";

    if (decision === "own_pending") {
      const { data: row, error: rowError } = await admin.from("trial_reservations")
        .select("id,generation,checkout_session_id,updated_at")
        .eq("id", reservationId).eq("generation", generation).eq("status", "reserved").single();
      if (rowError) throw rowError;

      if (row.checkout_session_id) {
        const previous = await stripe.checkout.sessions.retrieve(row.checkout_session_id);
        if (previous.status === "complete") {
          ownsReservation = false;
          if (previous.mode === "setup") {
            return json({ url: null, code: "activation_pending", trial: false, session_id: previous.id });
          }
          const subscriptionId = typeof previous.subscription === "string" ? previous.subscription : previous.subscription?.id;
          if (subscriptionId) await syncSubscription(stripe, admin, subscriptionId);
          return json({ url: null, code: "checkout_already_completed", trial: false, session_id: previous.id });
        }
        if (previous.status === "open") {
          ownsReservation = false;
          await stripe.checkout.sessions.expire(previous.id);
        }

        const { data: claimed, error: claimError } = await admin.from("trial_reservations")
          .update({ checkout_session_id: null, checkout_expires_at: null })
          .eq("id", row.id).eq("generation", row.generation).eq("status", "reserved")
          .eq("checkout_session_id", row.checkout_session_id).select("id");
        if (claimError) throw claimError;
        if (!claimed || claimed.length === 0) {
          ownsReservation = false;
          return json({ url: null, code: "checkout_in_progress", trial: true });
        }
        ownsReservation = true;
      } else {
        if (Date.now() - new Date(row.updated_at).getTime() < IN_FLIGHT_MS) {
          return json({ url: null, code: "checkout_in_progress", trial: true });
        }
        const { data: claimed, error: claimError } = await admin.from("trial_reservations")
          .update({ stripe_customer_id: customerId })
          .eq("id", row.id).eq("generation", row.generation).eq("status", "reserved")
          .eq("updated_at", row.updated_at).is("checkout_session_id", null).select("id");
        if (claimError) throw claimError;
        if (!claimed || claimed.length === 0) {
          return json({ url: null, code: "checkout_in_progress", trial: true });
        }
        ownsReservation = true;
      }
    }
  }

  try {
    // 6. Verify accepted terms match actual trial eligibility.
    const trialSeconds = trial ? TRIAL_SECONDS : 0;
    if (consent.data.trial_seconds !== trialSeconds) {
      await releaseOwnGrant();
      return json({ url: null, code: "terms_changed", trial_seconds: trialSeconds, terms_version: TERMS_VERSION });
    }

    // 7. Record immutable consent snapshot with live Stripe price values.
    const interval = price.recurring?.interval as "month" | "year";
    const intervalCount = price.recurring?.interval_count ?? 1;
    const termsText = renderTerms({
      locale: consent.data.locale,
      plan,
      currency,
      unitAmount: price.unit_amount ?? 0,
      interval,
      intervalCount,
      trialSeconds,
    });
    const { data: consentRow, error: consentError } = await admin.from("billing_consents").insert({
      terms_version: TERMS_VERSION,
      terms_locale: consent.data.locale,
      terms_text: termsText,
      plan,
      price_id: price.id,
      currency,
      unit_amount: price.unit_amount,
      billing_interval: interval,
      interval_count: intervalCount,
      trial_seconds: trialSeconds,
      stripe_customer_id: customerId,
    }).select("id").single();
    if (consentError) throw consentError;

    // 8. Setup-mode card screen: subscription is created only after verifying card country & setup.
    const expiresAt = Math.floor(Date.now() / 1000) + 35 * 60;
    const idempotencyKey = parsed.data.request_id
      ? `checkout-v2:${user.id}:${parsed.data.request_id}`
      : undefined;
    const session = await stripe.checkout.sessions.create({
      mode: "setup",
      customer: customerId,
      client_reference_id: user.id,
      payment_method_types: ["card"],
      expires_at: expiresAt,
      success_url: `${origin}/sucesso?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/planos`,
      custom_text: { submit: { message: checkoutNotice(consent.data.locale, termsText) } },
      metadata: {
        plan,
        supabase_user_id: user.id,
        trial: trial ? "true" : "false",
        price_id: price.id,
        currency,
        country: region.country,
        consent_id: consentRow.id,
        access_from_brazil: region.country === "BR" ? "true" : "not_required",
      },
      setup_intent_data: { metadata: { plan, supabase_user_id: user.id, price_id: price.id } },
    }, idempotencyKey ? { idempotencyKey } : undefined);

    const links = await Promise.all([
      admin.from("billing_consents").update({ checkout_session_id: session.id }).eq("id", consentRow.id),
      admin.from("billing_regions")
        .update({ activation_session_id: session.id, activation_attempts: 0, activation_failed_at: null })
        .eq("user_id", user.id),
      ...(trial && reservationId && generation
        ? [admin.from("trial_reservations")
          .update({
            checkout_session_id: session.id,
            stripe_customer_id: customerId,
            checkout_expires_at: new Date(expiresAt * 1000).toISOString(),
          })
          .eq("id", reservationId).eq("generation", generation).eq("status", "reserved")
          .is("checkout_session_id", null).select("id")]
        : []),
    ]);
    const linkError = links.find((l) => l.error)?.error;
    const reservationUnlinked = trial && reservationId && generation &&
      (!(links[2]?.data) || (links[2]?.data as unknown[]).length === 0);
    if (linkError || reservationUnlinked) {
      await stripe.checkout.sessions.expire(session.id).catch(() => undefined);
      throw linkError ?? new Error("Checkout could not be linked to its reservation");
    }

    ownsReservation = false;
    return json({ url: session.url, trial, currency, session_id: session.id });
  } catch (error) {
    await releaseOwnGrant();
    throw error;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const capabilities = getBillingCapabilities(Deno.env.toObject());
    return await runWithBillingCapability(capabilities.checkoutV2, "CHECKOUT_V2_DISABLED", () => handleCheckout(req));
  } catch (error) {
    if (error instanceof BillingDisabledError) {
      return json({ error: "This checkout is not available", code: error.code }, 503);
    }
    console.warn("Checkout v2 failed", { message: error instanceof Error ? error.message : String(error) });
    return json({ error: "Could not start checkout", code: "CHECKOUT_FAILED" }, 500);
  }
});
