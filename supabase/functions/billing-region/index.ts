// Billing country decided on the server from the connection IP: Brazil (reais) only for
// accesses from Brazil, dollars otherwise. The browser never chooses BRL directly.
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.23.8";
import { releaseExpiredSession } from "../_shared/activation.ts";
import { accessCountry } from "../_shared/accessCountry.ts";
import { getAdminClient, getStripe } from "../_shared/stripeProduction.ts";
import { COUNTRY_CURRENCY, holdsLiveSubscription } from "../_shared/subscriptionState.ts";

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("get") }),
  z.object({ action: z.literal("detect") }),
  z.object({ action: z.literal("use_usd") }),
]);

const COLUMNS = "country, currency, locked_at, activation_session_id, activation_review_at";
// deno-lint-ignore no-explicit-any
const view = (row: any) => row ? { country: row.country, currency: row.currency, locked: row.locked_at !== null } : null;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);

    const admin = getAdminClient();
    const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
    const { data: userData } = token ? await admin.auth.getUser(token) : { data: { user: null } };
    const user = userData?.user;
    if (!user) {
      if (parsed.data.action !== "detect") return json({ error: "Not authenticated" }, 401);
      const country = await accessCountry(req);
      return json({ region: { country, currency: COUNTRY_CURRENCY[country], locked: false } });
    }

    const { data: current, error: readError } = await admin.from("billing_regions")
      .select(COLUMNS).eq("user_id", user.id).maybeSingle();
    if (readError) throw readError;
    if (parsed.data.action === "get") return json({ region: view(current) });

    const country = parsed.data.action === "detect" ? await accessCountry(req) : "US";
    if (current?.country === country) return json({ region: view(current) });
    if (current?.activation_review_at) return json({ region: view(current), code: "under_review" });

    const { data: subs, error: subsError } = await admin.from("subscriptions").select("status").eq("user_id", user.id);
    if (subsError) throw subsError;
    if ((subs ?? []).some((s) => holdsLiveSubscription(s.status))) {
      return json({ region: view(current), code: "locked" });
    }

    if (current?.activation_session_id) {
      const stripe = getStripe();
      const previous = await stripe.checkout.sessions.retrieve(current.activation_session_id);
      if (previous.status === "complete") return json({ region: view(current), code: "activation_pending" });
      if (previous.status === "open") await stripe.checkout.sessions.expire(previous.id);
      await releaseExpiredSession(stripe, admin, previous.id);
    }

    const { data: saved, error: saveError } = await admin.from("billing_regions")
      .upsert({ user_id: user.id, country, currency: COUNTRY_CURRENCY[country] }, { onConflict: "user_id" })
      .select(COLUMNS).single();
    if (saveError) throw saveError;
    return json({ region: view(saved) });
  } catch (error) {
    console.log(`[BILLING-REGION] ERROR - ${error instanceof Error ? error.message : String(error)}`);
    return json({ error: "Could not save the country" }, 500);
  }
});