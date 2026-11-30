// Returns the exact price, currency, period and terms the user must accept before the card screen.
// Every value is read live from Stripe on the server; the app only displays it.
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.23.8";
import { getAdminClient, getPlanPrice, getStripe, trialStillAvailable } from "../_shared/stripeProduction.ts";
import {
  type PlanId, PLAN_IDS, TERMS_VERSION, TRIAL_SECONDS, describePeriod, formatPrice, isCountry, renderTerms, storedCurrency,
} from "../_shared/subscriptionState.ts";

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const Body = z.object({
  plan: z.enum(PLAN_IDS as [string, ...string[]]),
  locale: z.enum(["pt", "en", "es"]).default("pt"),
  skip_trial: z.boolean().optional(),
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);
    const plan = parsed.data.plan as PlanId;
    const locale = parsed.data.locale;
    const skipTrial = parsed.data.skip_trial === true;

    const admin = getAdminClient();
    const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
    const { data: userData, error: userError } = await admin.auth.getUser(token);
    const user = userData?.user;
    if (userError || !user?.email) return json({ error: "Not authenticated" }, 401);

    const { data: region, error: regionError } = await admin.from("billing_regions")
      .select("country, currency").eq("user_id", user.id).maybeSingle();
    if (regionError) throw regionError;
    if (!region || !isCountry(region.country)) return json({ quote: null, code: "region_required" });
    const currency = storedCurrency(region.currency);

    const price = await getPlanPrice(getStripe(), plan, currency);
    const trialSeconds = !skipTrial && (await trialStillAvailable(admin, user.id, user.email)) ? TRIAL_SECONDS : 0;
    const interval = price.recurring?.interval as "month" | "year";
    const intervalCount = price.recurring?.interval_count ?? 1;
    const unitAmount = price.unit_amount ?? 0;

    return json({
      quote: {
        plan,
        country: region.country,
        currency,
        unit_amount: unitAmount,
        interval,
        interval_count: intervalCount,
        trial_seconds: trialSeconds,
        skip_trial: skipTrial,
        price_display: formatPrice(unitAmount, currency),
        period_display: describePeriod(locale, interval, intervalCount),
        terms_version: TERMS_VERSION,
        terms_locale: locale,
        terms_text: renderTerms({ locale, plan, currency, unitAmount, interval, intervalCount, trialSeconds }),
      },
    });
  } catch (error) {
    console.log(`[BILLING-QUOTE] ERROR - ${error instanceof Error ? error.message : String(error)}`);
    return json({ error: "Could not load the plan" }, 500);
  }
});