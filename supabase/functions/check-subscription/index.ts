import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { type SupabaseClient } from "npm:@supabase/supabase-js@2.57.2";
import { type ActivationOutcome, activateFromSession } from "../_shared/activation.ts";
import {
  getAdminClient, getStripe, syncCustomerSubscriptions, trialStillAvailable,
} from "../_shared/stripeProduction.ts";
import {
  type SubscriptionRow, accessSnapshot, grantsAccess, holdsLiveSubscription, looksStale,
} from "../_shared/subscriptionState.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const COLUMNS =
  "user_id, stripe_customer_id, stripe_subscription_id, status, plan, price_id, currency, trial_end, current_period_end, cancel_at_period_end, cancel_at";

const logStep = (step: string, details?: Record<string, unknown>) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : "";
  console.log(`[CHECK-SUBSCRIPTION] ${step}${detailsStr}`);
};

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const syncSnapshot = async (
  supabaseClient: SupabaseClient,
  // deno-lint-ignore no-explicit-any
  user: any,
  snapshot: {
    subscribed: boolean;
    plan: string | null;
    subscriptionId: string | null;
    subscriptionEnd: string | null;
    customerId: string | null;
  },
) => {
  const nextAppMetadata = {
    ...(user.app_metadata ?? {}),
    subscription_status: snapshot.subscribed ? "active" : "inactive",
    is_active: snapshot.subscribed,
    stripe_customer_id: snapshot.customerId,
    subscription_id: snapshot.subscriptionId,
    plan: snapshot.plan,
    subscription_end: snapshot.subscriptionEnd,
  };

  const hasChanged =
    nextAppMetadata.subscription_status !== user.app_metadata?.subscription_status ||
    nextAppMetadata.is_active !== user.app_metadata?.is_active ||
    nextAppMetadata.stripe_customer_id !== user.app_metadata?.stripe_customer_id ||
    nextAppMetadata.subscription_id !== user.app_metadata?.subscription_id ||
    nextAppMetadata.plan !== user.app_metadata?.plan ||
    nextAppMetadata.subscription_end !== user.app_metadata?.subscription_end;

  if (!hasChanged) return;

  const { error } = await supabaseClient.auth.admin.updateUserById(user.id, {
    app_metadata: nextAppMetadata,
  });

  if (error) {
    logStep("Failed to sync auth metadata", { userId: user.id, error: error.message });
    return;
  }

  logStep("Auth metadata synced", {
    userId: user.id,
    subscribed: snapshot.subscribed,
    plan: snapshot.plan,
    customerId: snapshot.customerId,
  });
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const admin = getAdminClient();

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Not authenticated" }, 401);

    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await admin.auth.getUser(token);
    const user = userData?.user;
    if (userError || !user?.email) return json({ error: "Not authenticated" }, 401);

    // 1. Admin / manual unlimited entitlement grants immediate access without Stripe.
    const { data: entitlements } = await admin
      .from("user_entitlements")
      .select("access_type, source")
      .eq("user_id", user.id)
      .eq("access_type", "unlimited")
      .limit(1);

    if (entitlements && entitlements.length > 0) {
      await syncSnapshot(admin, user, {
        subscribed: true,
        plan: "unlimited",
        subscriptionId: null,
        subscriptionEnd: null,
        customerId: null,
      });
      return json({
        subscribed: true,
        plan: "unlimited",
        status: "unlimited",
        currency: null,
        subscription_id: null,
        subscription_end: null,
        trial_end: null,
        cancel_at_period_end: false,
        needs_payment_update: false,
        trial_available: false,
        region: null,
        activation: null,
        under_review: false,
      });
    }

    // 2. Stored Stripe subscription mirror decides access; metadata never grants paid access.
    const readRows = async () => {
      const { data, error } = await admin.from("subscriptions").select(COLUMNS).eq("user_id", user.id);
      if (error) throw error;
      return (data ?? []) as SubscriptionRow[];
    };
    const readRegion = async () => {
      const { data, error } = await admin.from("billing_regions")
        .select("country, currency, locked_at, activation_session_id, activation_review_at, last_mismatch_at")
        .eq("user_id", user.id).maybeSingle();
      if (error) throw error;
      return data;
    };

    let rows = await readRows();
    let region = await readRegion();
    let activation: ActivationOutcome | "error" | null = null;

    // 2b. Settle a finished card-setup screen if webhook has not completed yet.
    if (region?.activation_session_id && !rows.some((r) => holdsLiveSubscription(r.status))) {
      try {
        activation = await activateFromSession(getStripe(), admin, region.activation_session_id);
      } catch (activationError) {
        activation = "error";
        logStep("Activation failed", {
          message: activationError instanceof Error ? activationError.message : String(activationError),
        });
      }
      rows = await readRows();
      region = await readRegion();
    }

    // 3. Missing, inactive or period-ended state is re-read live from Stripe before answering.
    if (looksStale(rows, Date.now())) {
      try {
        const stripe = getStripe();
        const customerIds = new Set(rows.map((r) => r.stripe_customer_id));
        const metaCustomer = typeof user.app_metadata?.stripe_customer_id === "string"
          ? user.app_metadata.stripe_customer_id
          : null;
        if (metaCustomer) customerIds.add(metaCustomer);
        if (customerIds.size === 0) {
          const { data: candidates } = await stripe.customers.list({ email: user.email, limit: 20 });
          for (const candidate of candidates) {
            if (candidate.metadata?.supabase_user_id === user.id) customerIds.add(candidate.id);
          }
        }
        for (const customerId of customerIds) {
          await syncCustomerSubscriptions(stripe, admin, customerId);
        }
        rows = await readRows();
      } catch (syncError) {
        logStep("Stripe re-read failed", {
          message: syncError instanceof Error ? syncError.message : String(syncError),
        });
      }
      rows = rows.map((r) => (grantsAccess(r.status) && looksStale([r], Date.now()) ? { ...r, status: "unconfirmed" } : r));
    }

    const trialAvailable = await trialStillAvailable(admin, user.id, user.email);
    const snapshot = accessSnapshot(rows);
    const primaryCustomerId = rows.find((r) => r.stripe_subscription_id === snapshot.subscription_id)?.stripe_customer_id
      ?? rows[0]?.stripe_customer_id
      ?? (typeof user.app_metadata?.stripe_customer_id === "string" ? user.app_metadata.stripe_customer_id : null);

    await syncSnapshot(admin, user, {
      subscribed: snapshot.subscribed,
      plan: snapshot.plan,
      subscriptionId: snapshot.subscription_id,
      subscriptionEnd: snapshot.subscription_end,
      customerId: primaryCustomerId,
    });

    return json({
      ...snapshot,
      trial_available: trialAvailable,
      region: region
        ? {
          country: region.country,
          currency: region.currency,
          locked: region.locked_at !== null,
          pending: region.activation_session_id !== null,
          last_mismatch_at: region.last_mismatch_at,
        }
        : null,
      activation,
      under_review: Boolean(region?.activation_review_at),
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR", { message: errorMessage });
    return json({ error: "Could not check subscription" }, 500);
  }
});
