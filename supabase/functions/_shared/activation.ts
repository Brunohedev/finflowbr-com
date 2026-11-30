// Second step of multi-currency checkout: after Stripe saves the card in setup mode,
// the backend checks the card (reais require a card issued in Brazil) and only then
// creates the subscription. When anything is uncertain, nothing is released or granted.
import type Stripe from "https://esm.sh/stripe@18.5.0";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.57.2";
import { getPlanPrice, listCustomerSubscriptions, syncSubscription } from "./stripeProduction.ts";
import {
  TRIAL_DAYS, TRIAL_SECONDS, holdsLiveSubscription, isCountry, isPlanId, verifyCardSetup,
} from "./subscriptionState.ts";

export type ActivationOutcome =
  | "activated"
  | "already_subscribed"
  | "card_country_mismatch"
  | "card_invalid"
  | "payment_failed"
  | "under_review"
  | "in_progress"
  | "not_complete"
  | "ignored";

const MAX_ATTEMPTS = 5;
const IN_FLIGHT_MS = 45_000;

const idOf = (value: unknown): string | null =>
  typeof value === "string" ? value
    : value && typeof value === "object" && "id" in value ? String((value as { id: unknown }).id) : null;

const log = (step: string, details?: Record<string, unknown>) =>
  console.log(`[ACTIVATION] ${step}${details ? ` - ${JSON.stringify(details)}` : ""}`);

async function must<T extends { error: unknown }>(query: PromiseLike<T>): Promise<T> {
  const result = await query;
  if (result.error) throw result.error;
  return result;
}

async function flagReview(admin: SupabaseClient, userId: string, reason: string): Promise<"under_review"> {
  const now = new Date().toISOString();
  await must(admin.from("billing_regions")
    .update({ activation_review_at: now, activation_review_reason: reason, activation_failed_at: now })
    .eq("user_id", userId).is("activation_review_at", null));
  log("Flagged for review", { userId, reason });
  return "under_review";
}

/** Releases the trial reservation and activation lock only after Stripe reports the session expired. */
export async function releaseExpiredSession(stripe: Stripe, admin: SupabaseClient, sessionId: string): Promise<boolean> {
  const session = await stripe.checkout.sessions.retrieve(sessionId);
  if (!session.livemode) throw new Error("Non-live session rejected");
  if (session.status !== "expired") return false;
  await must(admin.from("trial_reservations")
    .update({ status: "released", released_at: new Date().toISOString() })
    .eq("checkout_session_id", sessionId).eq("status", "reserved"));
  await must(admin.from("billing_regions")
    .update({ activation_session_id: null, activation_attempts: 0 })
    .eq("activation_session_id", sessionId));
  return true;
}

export async function activateFromSession(
  stripe: Stripe,
  admin: SupabaseClient,
  sessionId: string,
): Promise<ActivationOutcome> {
  const session = await stripe.checkout.sessions.retrieve(sessionId, { expand: ["setup_intent.payment_method"] });
  if (!session.livemode) throw new Error("Non-live session rejected");
  if (session.mode !== "setup") return "ignored";
  const userId = session.client_reference_id ?? session.metadata?.supabase_user_id ?? null;
  const customerId = idOf(session.customer);
  if (!userId || !customerId) return "ignored";
  if (session.status !== "complete") return "not_complete";

  const { data: region } = await must(admin.from("billing_regions")
    .select("country, currency, locked_at, activation_session_id, activation_attempts, activation_review_at, updated_at")
    .eq("user_id", userId).maybeSingle());
  if (!region || region.activation_session_id !== session.id) return "ignored";
  if (region.activation_review_at) return "under_review";
  if (!isCountry(region.country)) return await flagReview(admin, userId, "invalid_region");

  if (region.activation_attempts > 0 && Date.now() - new Date(region.updated_at).getTime() < IN_FLIGHT_MS) {
    return "in_progress";
  }
  if (region.activation_attempts >= MAX_ATTEMPTS) return await flagReview(admin, userId, "too_many_attempts");
  const { data: claimed } = await must(admin.from("billing_regions")
    .update({ activation_attempts: region.activation_attempts + 1 })
    .eq("user_id", userId).eq("activation_session_id", session.id)
    .eq("activation_attempts", region.activation_attempts).select("user_id"));
  if (!claimed || claimed.length === 0) return "in_progress";

  const plan = session.metadata?.plan;
  const consentedPriceId = session.metadata?.price_id;
  const wantsTrial = session.metadata?.trial === "true";
  if (!isPlanId(plan) || !consentedPriceId) return await flagReview(admin, userId, "bad_session_metadata");

  // deno-lint-ignore no-explicit-any
  const intent: any = session.setup_intent && typeof session.setup_intent === "object" ? session.setup_intent : null;
  // deno-lint-ignore no-explicit-any
  const method: any = intent?.payment_method && typeof intent.payment_method === "object" ? intent.payment_method : null;
  if (intent && !intent.livemode) throw new Error("Non-live setup intent rejected");
  if (method && !method.livemode) throw new Error("Non-live payment method rejected");
  const check = verifyCardSetup({ setupIntent: intent, paymentMethod: method, customerId, country: region.country });
  const now = new Date().toISOString();

  const linkConsent = (subscriptionId: string) =>
    must(admin.from("billing_consents").update({ stripe_subscription_id: subscriptionId })
      .eq("checkout_session_id", session.id).is("stripe_subscription_id", null));
  const releaseReservation = () =>
    must(admin.from("trial_reservations").update({ status: "released", released_at: now })
      .eq("user_id", userId).eq("status", "reserved").eq("checkout_session_id", session.id));
  const closeAttempt = (extra: Record<string, unknown>) =>
    must(admin.from("billing_regions")
      .update({ activation_session_id: null, activation_attempts: 0, last_card_country: check.cardCountry, ...extra })
      .eq("user_id", userId).eq("activation_session_id", session.id));

  let subscriptions: Stripe.Subscription[];
  try {
    subscriptions = await listCustomerSubscriptions(stripe, customerId);
  } catch (error) {
    if (error instanceof Error && error.message === "INCOMPLETE_SUBSCRIPTION_LIST") {
      return await flagReview(admin, userId, "incomplete_subscription_list");
    }
    throw error;
  }
  const mine = subscriptions.find((s) => s.metadata?.checkout_session_id === session.id);
  const live = subscriptions.filter((s) => holdsLiveSubscription(s.status));
  if (mine || live.length > 0) {
    for (const s of new Set([...(mine ? [mine] : []), ...live])) await syncSubscription(stripe, admin, s.id);
    if (mine) await linkConsent(mine.id);
    else await releaseReservation();
    await closeAttempt({ activation_failed_at: null, ...(mine && check.ok ? { locked_at: region.locked_at ?? now } : {}) });
    log(mine ? "Subscription already created for this checkout" : "Customer already subscribed", { userId, sessionId });
    return mine ? "activated" : "already_subscribed";
  }

  if (!check.ok) {
    if (method?.id && idOf(method.customer)) {
      try {
        await stripe.paymentMethods.detach(method.id);
      } catch (_error) {
        return await flagReview(admin, userId, "card_detach_failed");
      }
    }
    await releaseReservation();
    await closeAttempt({ activation_failed_at: now, last_mismatch_at: now });
    log("Card refused", { userId, sessionId, reason: check.reason, billing: region.country, card: check.cardCountry });
    return check.reason === "country_mismatch" ? "card_country_mismatch" : "card_invalid";
  }

  const price = await getPlanPrice(stripe, plan, region.currency);
  if (price.id !== consentedPriceId) return await flagReview(admin, userId, "price_changed_since_consent");

  if (wantsTrial) {
    const { data: reservation } = await must(admin.from("trial_reservations").select("id")
      .eq("user_id", userId).eq("status", "reserved").eq("checkout_session_id", session.id).maybeSingle());
    if (!reservation) return await flagReview(admin, userId, "trial_reservation_missing");
  }

  await stripe.customers.update(customerId, { invoice_settings: { default_payment_method: method.id } });

  let subscription: Stripe.Subscription;
  try {
    subscription = await stripe.subscriptions.create({
      customer: customerId,
      items: [{ price: price.id, quantity: 1 }],
      default_payment_method: method.id,
      off_session: true,
      metadata: {
        plan, supabase_user_id: userId, checkout_session_id: session.id,
        currency: region.currency, country: region.country,
      },
      ...(wantsTrial
        ? { trial_period_days: TRIAL_DAYS, trial_settings: { end_behavior: { missing_payment_method: "cancel" } } }
        : { payment_behavior: "error_if_incomplete" }),
    }, { idempotencyKey: `finflow-live-activate-${session.id}` });
  } catch (error) {
    // deno-lint-ignore no-explicit-any
    const e = error as any;
    if (!wantsTrial && (e?.type === "StripeCardError" || e?.rawType === "card_error")) {
      await closeAttempt({ activation_failed_at: now });
      log("First charge refused", { userId, sessionId });
      return "payment_failed";
    }
    throw error;
  }
  if (!subscription.livemode) throw new Error("Non-live subscription rejected");

  await syncSubscription(stripe, admin, subscription.id);
  await linkConsent(subscription.id);
  await closeAttempt({ activation_failed_at: null, locked_at: region.locked_at ?? now });

  const trialSeconds = (subscription.trial_end ?? 0) - (subscription.trial_start ?? 0);
  if (subscription.currency !== region.currency || trialSeconds !== (wantsTrial ? TRIAL_SECONDS : 0)) {
    await flagReview(admin, userId, `subscription_terms_differ:${subscription.id}`);
  }
  log("Subscription created", { userId, sessionId, subscriptionId: subscription.id, trial: wantsTrial, currency: subscription.currency });
  return "activated";
}