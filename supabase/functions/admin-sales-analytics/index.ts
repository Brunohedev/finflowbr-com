// Admin-only read-only Sales Analytics aggregator.
// Confirmed purchases and revenue come strictly from Stripe Live paid invoices. Never returns PII.
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.23.8";
import type Stripe from "https://esm.sh/stripe@18.5.0";
import { getAdminClient, getStripe } from "../_shared/stripeProduction.ts";
import {
  aggregateSalesAnalytics,
  normalizeChannel,
  resolvePeriodRange,
  type CheckoutRecord,
  type FunnelEventRow,
  type PaidInvoiceRecord,
  type SalesChannel,
  type SalesCountry,
  type SalesCurrency,
  type TrialRecord,
} from "../_shared/salesAnalytics.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const BodySchema = z.object({
  preset: z.enum(["today", "7d", "30d", "custom"]).default("30d"),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  country: z.enum(["ALL", "BR", "US"]).default("ALL"),
  currency: z.enum(["ALL", "usd", "brl"]).default("ALL"),
  tz_offset_minutes: z.number().int().min(-720).max(840).default(180),
});

const MAX_STRIPE_PAGES = 20;

async function paginateStripe<T extends { id: string }>(
  fetchPage: (startingAfter?: string) => Promise<{ data: T[]; has_more: boolean }>,
): Promise<T[]> {
  const all: T[] = [];
  let cursor: string | undefined;
  for (let i = 0; i < MAX_STRIPE_PAGES; i += 1) {
    const page = await fetchPage(cursor);
    all.push(...page.data);
    if (!page.has_more || page.data.length === 0) break;
    cursor = page.data[page.data.length - 1].id;
  }
  return all;
}

function toCurrency(value: string | null | undefined, fallbackCountry: SalesCountry): SalesCurrency {
  const lower = (value ?? "").toLowerCase();
  if (lower === "brl") return "brl";
  if (lower === "usd") return "usd";
  return fallbackCountry === "BR" ? "brl" : "usd";
}

function toCountry(
  regionCountry: string | null | undefined,
  metaCountry: string | null | undefined,
  linkCountry: string | null | undefined,
  currency: string | null | undefined,
): SalesCountry {
  if (regionCountry === "BR" || metaCountry === "BR" || linkCountry === "BR") return "BR";
  if (regionCountry === "US" || metaCountry === "US" || linkCountry === "US") return "US";
  return (currency ?? "").toLowerCase() === "brl" ? "BR" : "US";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "").trim();
    if (!token) return json({ error: "Unauthorized" }, 401);

    const admin = getAdminClient();
    const { data: userData, error: authErr } = await admin.auth.getUser(token);
    if (authErr || !userData?.user) return json({ error: "Unauthorized" }, 401);

    const { data: isAdmin, error: roleErr } = await admin.rpc("has_role", {
      _user_id: userData.user.id,
      _role: "admin",
    });
    if (roleErr) throw roleErr;
    if (isAdmin !== true) return json({ error: "Forbidden" }, 403);

    const parsed = BodySchema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);

    const { preset, from, to, country, currency, tz_offset_minutes } = parsed.data;
    const range = resolvePeriodRange(preset, from, to, Date.now(), tz_offset_minutes);
    const prevStartSec = Math.floor(range.prevStartMs / 1000);
    const endSec = Math.floor(range.endMs / 1000);
    const prevStartIso = new Date(range.prevStartMs).toISOString();
    const endIso = new Date(range.endMs).toISOString();

    const stripe = getStripe();

    const [
      stripeSessions,
      stripeInvoices,
      stripeSubs,
      eventsRes,
      linksRes,
      subsDbRes,
      regionsRes,
      consentsRes,
    ] = await Promise.all([
      paginateStripe<Stripe.Checkout.Session>((starting_after) =>
        stripe.checkout.sessions.list({ created: { gte: prevStartSec, lte: endSec }, limit: 100, starting_after })
      ),
      paginateStripe<Stripe.Invoice>((starting_after) =>
        stripe.invoices.list({ status: "paid", created: { gte: prevStartSec, lte: endSec }, limit: 100, starting_after })
      ),
      paginateStripe<Stripe.Subscription>((starting_after) =>
        stripe.subscriptions.list({ status: "all", created: { gte: prevStartSec, lte: endSec }, limit: 100, starting_after })
      ),
      admin
        .from("sales_funnel_events")
        .select("occurred_at, event_type, visitor_id, channel, utm_campaign, influencer, country")
        .gte("occurred_at", prevStartIso)
        .lte("occurred_at", endIso)
        .limit(50000),
      admin.from("sales_visitor_links").select("user_id, channel, utm_campaign, influencer, country"),
      admin.from("subscriptions").select("user_id, stripe_customer_id, stripe_subscription_id, currency"),
      admin.from("billing_regions").select("user_id, country, currency"),
      admin.from("billing_consents").select("checkout_session_id, stripe_customer_id, stripe_subscription_id, currency"),
    ]);

    if (eventsRes.error) throw eventsRes.error;
    if (linksRes.error) throw linksRes.error;
    if (subsDbRes.error) throw subsDbRes.error;
    if (regionsRes.error) throw regionsRes.error;
    if (consentsRes.error) throw consentsRes.error;

    type Attr = { channel: SalesChannel; utm_campaign: string | null; influencer: string | null; country: string | null };
    const linkByUser = new Map<string, Attr>();
    for (const row of linksRes.data ?? []) {
      linkByUser.set(row.user_id, {
        channel: normalizeChannel(row.channel),
        utm_campaign: row.utm_campaign,
        influencer: row.influencer,
        country: row.country,
      });
    }

    const regionByUser = new Map<string, { country: string; currency: string }>();
    for (const row of regionsRes.data ?? []) {
      regionByUser.set(row.user_id, { country: row.country, currency: row.currency });
    }

    const userByCustomer = new Map<string, string>();
    const userBySub = new Map<string, string>();
    for (const row of subsDbRes.data ?? []) {
      if (row.stripe_customer_id) userByCustomer.set(row.stripe_customer_id, row.user_id);
      if (row.stripe_subscription_id) userBySub.set(row.stripe_subscription_id, row.user_id);
    }

    const consentBySession = new Map<string, { currency: string; customerId: string }>();
    for (const row of consentsRes.data ?? []) {
      if (row.checkout_session_id) {
        consentBySession.set(row.checkout_session_id, {
          currency: row.currency,
          customerId: row.stripe_customer_id,
        });
      }
    }

    // Also learn customer->userId from live checkout sessions metadata when present
    for (const s of stripeSessions) {
      const custId = typeof s.customer === "string" ? s.customer : s.customer?.id;
      const uid = s.metadata?.supabase_user_id || s.client_reference_id;
      if (custId && uid && !userByCustomer.has(custId)) userByCustomer.set(custId, uid);
    }

    const resolveAttr = (userId: string | null | undefined) => {
      const link = userId ? linkByUser.get(userId) : undefined;
      return {
        channel: link?.channel ?? ("direct" as SalesChannel),
        utm_campaign: link?.utm_campaign ?? null,
        influencer: link?.influencer ?? null,
        linkCountry: link?.country ?? null,
      };
    };

    const checkouts: CheckoutRecord[] = stripeSessions
      .filter((s) => s.livemode === true)
      .map((s) => {
        const custId = typeof s.customer === "string" ? s.customer : s.customer?.id;
        const userId = s.metadata?.supabase_user_id || s.client_reference_id || (custId ? userByCustomer.get(custId) : undefined);
        const attr = resolveAttr(userId);
        const region = userId ? regionByUser.get(userId) : undefined;
        const consent = consentBySession.get(s.id);
        const rawCurrency = s.currency ?? consent?.currency ?? s.metadata?.currency ?? region?.currency;
        const resolvedCountry = toCountry(region?.country, s.metadata?.country, attr.linkCountry, rawCurrency);
        return {
          id: s.id,
          createdSec: s.created,
          country: resolvedCountry,
          currency: toCurrency(rawCurrency, resolvedCountry),
          channel: attr.channel,
          utm_campaign: attr.utm_campaign,
          influencer: attr.influencer,
        };
      });

    const invoices: PaidInvoiceRecord[] = stripeInvoices
      .filter((inv) => inv.livemode === true && inv.status === "paid" && inv.amount_paid > 0)
      .map((inv) => {
        const custId = typeof inv.customer === "string" ? inv.customer : inv.customer?.id;
        const subId = typeof inv.subscription === "string" ? inv.subscription : inv.subscription?.id;
        const userId = (subId ? userBySub.get(subId) : undefined) ?? (custId ? userByCustomer.get(custId) : undefined);
        const attr = resolveAttr(userId);
        const region = userId ? regionByUser.get(userId) : undefined;
        const resolvedCountry = toCountry(region?.country, null, attr.linkCountry, inv.currency);
        return {
          id: inv.id,
          createdSec: inv.status_transitions?.paid_at ?? inv.created,
          amountPaidCents: inv.amount_paid,
          currency: toCurrency(inv.currency, resolvedCountry),
          country: resolvedCountry,
          channel: attr.channel,
          utm_campaign: attr.utm_campaign,
          influencer: attr.influencer,
        };
      });

    const trials: TrialRecord[] = stripeSubs
      .filter((sub) => sub.livemode === true && sub.trial_start != null && sub.trial_end != null && sub.trial_end > sub.trial_start)
      .map((sub) => {
        const custId = typeof sub.customer === "string" ? sub.customer : sub.customer?.id;
        const userId = sub.metadata?.supabase_user_id || userBySub.get(sub.id) || (custId ? userByCustomer.get(custId) : undefined);
        const attr = resolveAttr(userId);
        const region = userId ? regionByUser.get(userId) : undefined;
        const rawCurrency = sub.currency ?? region?.currency;
        const resolvedCountry = toCountry(region?.country, sub.metadata?.country, attr.linkCountry, rawCurrency);
        return {
          id: sub.id,
          createdSec: sub.created,
          country: resolvedCountry,
          currency: toCurrency(rawCurrency, resolvedCountry),
          channel: attr.channel,
          utm_campaign: attr.utm_campaign,
          influencer: attr.influencer,
        };
      });

    const payload = aggregateSalesAnalytics({
      preset,
      startMs: range.startMs,
      endMs: range.endMs,
      prevStartMs: range.prevStartMs,
      prevEndMs: range.prevEndMs,
      countryFilter: country,
      currencyFilter: currency,
      events: (eventsRes.data ?? []) as FunnelEventRow[],
      checkouts,
      invoices,
      trials,
      updatedAt: new Date().toISOString(),
    });

    return json(payload, 200);
  } catch (error) {
    console.log(`[ADMIN-SALES-ANALYTICS] ERROR - ${error instanceof Error ? error.message : String(error)}`);
    return json({ error: "Could not load sales analytics" }, 500);
  }
});