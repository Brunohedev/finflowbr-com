// Anonymous acquisition funnel tracker (visits, subscription CTA clicks, and authenticated visitor-to-user link).
// Never stores names, emails, or IP addresses; country is resolved server-side from cf-connecting-ip.
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.23.8";
import { accessCountry } from "../_shared/accessCountry.ts";
import { getAdminClient } from "../_shared/stripeProduction.ts";
import { classifyChannel, normalizeTag } from "../_shared/salesAnalytics.ts";

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const BodySchema = z.object({
  event_type: z.enum(["visit", "cta_click", "link_user"]),
  visitor_id: z.string().uuid(),
  session_id: z.string().uuid().optional().nullable(),
  path: z.string().max(120).optional().nullable(),
  utm_source: z.string().max(100).optional().nullable(),
  utm_medium: z.string().max(100).optional().nullable(),
  utm_campaign: z.string().max(100).optional().nullable(),
  utm_content: z.string().max(100).optional().nullable(),
  influencer: z.string().max(100).optional().nullable(),
  referrer_host: z.string().max(120).optional().nullable(),
  fbclid: z.string().max(100).optional().nullable(),
  ttclid: z.string().max(100).optional().nullable(),
  igsh: z.string().max(100).optional().nullable(),
  plan: z.string().max(40).optional().nullable(),
  cta_kind: z.enum(["trial", "direct", "vsl"]).optional().nullable(),
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const parsed = BodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);

    const d = parsed.data;
    const country = await accessCountry(req);
    const channel = classifyChannel({
      utmSource: d.utm_source,
      referrerHost: d.referrer_host,
      fbclid: d.fbclid,
      ttclid: d.ttclid,
      igsh: d.igsh,
    });
    const utmCampaign = normalizeTag(d.utm_campaign);
    const influencer = normalizeTag(d.influencer);
    const admin = getAdminClient();

    if (d.event_type === "link_user") {
      const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "").trim();
      if (!token) return json({ error: "Not authenticated" }, 401);
      const { data: userData, error: authErr } = await admin.auth.getUser(token);
      if (authErr || !userData?.user) return json({ error: "Not authenticated" }, 401);

      const { data: existing } = await admin
        .from("sales_visitor_links")
        .select("channel, utm_campaign, influencer")
        .eq("user_id", userData.user.id)
        .maybeSingle();

      // Preserve existing attribution if it already carries a non-direct source or campaign/influencer.
      const keepExisting = existing && (existing.channel !== "direct" || existing.utm_campaign || existing.influencer);
      if (!keepExisting) {
        const { error: upsertErr } = await admin.from("sales_visitor_links").upsert({
          user_id: userData.user.id,
          visitor_id: d.visitor_id,
          channel,
          utm_campaign: utmCampaign,
          influencer,
          country,
        }, { onConflict: "user_id" });
        if (upsertErr) throw upsertErr;
      }
      return json({ ok: true });
    }

    const { error: insertErr } = await admin.from("sales_funnel_events").insert({
      event_type: d.event_type,
      visitor_id: d.visitor_id,
      session_id: d.session_id ?? null,
      path: normalizeTag(d.path, 120),
      channel,
      utm_source: normalizeTag(d.utm_source),
      utm_medium: normalizeTag(d.utm_medium),
      utm_campaign: utmCampaign,
      utm_content: normalizeTag(d.utm_content),
      influencer,
      referrer_host: normalizeTag(d.referrer_host, 120),
      country,
      plan: normalizeTag(d.plan, 40),
      cta_kind: d.cta_kind ?? null,
    });
    if (insertErr) throw insertErr;

    return json({ ok: true });
  } catch (error) {
    console.log(`[TRACK-FUNNEL] ERROR - ${error instanceof Error ? error.message : String(error)}`);
    return json({ error: "Tracking failed" }, 500);
  }
});