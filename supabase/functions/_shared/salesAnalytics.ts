export type SalesChannel = "instagram" | "tiktok" | "direct" | "other";
export type SalesCountry = "BR" | "US";
export type SalesCurrency = "usd" | "brl";
export type PeriodPreset = "today" | "7d" | "30d" | "custom";

export interface FunnelEventRow {
  occurred_at: string;
  event_type: string;
  visitor_id: string;
  channel: string;
  utm_campaign: string | null;
  influencer: string | null;
  country: string | null;
}

export interface CheckoutRecord {
  id: string;
  createdSec: number;
  country: SalesCountry;
  currency: SalesCurrency;
  channel: SalesChannel;
  utm_campaign: string | null;
  influencer: string | null;
}

export interface PaidInvoiceRecord {
  id: string;
  createdSec: number;
  amountPaidCents: number;
  currency: SalesCurrency;
  country: SalesCountry;
  channel: SalesChannel;
  utm_campaign: string | null;
  influencer: string | null;
}

export interface TrialRecord {
  id: string;
  createdSec: number;
  country: SalesCountry;
  currency: SalesCurrency;
  channel: SalesChannel;
  utm_campaign: string | null;
  influencer: string | null;
}

export interface MetricDelta {
  diff: number;
  pct: number | null;
}

export interface PeriodSummary {
  uniqueVisitors: number;
  ctaClicks: number;
  checkoutsStarted: number;
  trialsStarted: number;
  confirmedPurchases: number;
  revenueUsdCents: number;
  revenueBrlCents: number;
  conversionRates: {
    visitToClick: number | null;
    clickToCheckout: number | null;
    checkoutToPurchase: number | null;
    visitToPurchase: number | null;
  };
}

export interface ChannelBreakdownRow {
  channel: SalesChannel;
  uniqueVisitors: number;
  ctaClicks: number;
  checkoutsStarted: number;
  confirmedPurchases: number;
  conversionRate: number | null;
  revenueUsdCents: number;
  revenueBrlCents: number;
}

export interface CountryBreakdownRow {
  country: SalesCountry;
  uniqueVisitors: number;
  ctaClicks: number;
  checkoutsStarted: number;
  trialsStarted: number;
  confirmedPurchases: number;
  conversionRate: number | null;
  revenueUsdCents: number;
  revenueBrlCents: number;
}

export interface CurrencyBreakdownRow {
  currency: SalesCurrency;
  checkoutsStarted: number;
  trialsStarted: number;
  confirmedPurchases: number;
  revenueCents: number;
}

export interface CampaignBreakdownRow {
  campaign: string;
  influencer: string | null;
  channel: SalesChannel;
  uniqueVisitors: number;
  ctaClicks: number;
  checkoutsStarted: number;
  confirmedPurchases: number;
  conversionRate: number | null;
  revenueUsdCents: number;
  revenueBrlCents: number;
}

export interface SalesAnalyticsPayload {
  period: {
    preset: PeriodPreset;
    start: string;
    end: string;
    previousStart: string;
    previousEnd: string;
  };
  filters: {
    country: "ALL" | SalesCountry;
    currency: "ALL" | SalesCurrency;
  };
  current: PeriodSummary;
  previous: PeriodSummary;
  deltas: {
    uniqueVisitors: MetricDelta;
    ctaClicks: MetricDelta;
    checkoutsStarted: MetricDelta;
    trialsStarted: MetricDelta;
    confirmedPurchases: MetricDelta;
    revenueUsdCents: MetricDelta;
    revenueBrlCents: MetricDelta;
  };
  byChannel: ChannelBreakdownRow[];
  byCountry: CountryBreakdownRow[];
  byCurrency: CurrencyBreakdownRow[];
  byCampaign: CampaignBreakdownRow[];
  updatedAt: string;
}

export function normalizeTag(value: unknown, maxLen = 100): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value.trim().replace(/[\u0000-\u001F\u007F]/g, "").slice(0, maxLen);
  return cleaned.length > 0 ? cleaned : null;
}

export function normalizeChannel(value: unknown): SalesChannel {
  if (value === "instagram" || value === "tiktok" || value === "direct" || value === "other") return value;
  return "direct";
}

export function classifyChannel(input: {
  utmSource?: string | null;
  referrerHost?: string | null;
  fbclid?: string | null;
  ttclid?: string | null;
  igsh?: string | null;
}): SalesChannel {
  const src = (input.utmSource ?? "").trim().toLowerCase();
  const ref = (input.referrerHost ?? "").trim().toLowerCase();

  if (src === "ig" || src === "insta" || src.includes("instagram") || Boolean(input.igsh) || ref.includes("instagram.com") || ref.includes("l.instagram.com")) {
    return "instagram";
  }
  if (src === "tt" || src.includes("tiktok") || Boolean(input.ttclid) || ref.includes("tiktok.com")) {
    return "tiktok";
  }
  if (src === "direct" || (!src && !ref && !input.fbclid)) {
    return "direct";
  }
  return "other";
}

export function resolvePeriodRange(
  preset: PeriodPreset,
  customFrom: string | undefined,
  customTo: string | undefined,
  nowMs = Date.now(),
  tzOffsetMinutes = 180,
): { startMs: number; endMs: number; prevStartMs: number; prevEndMs: number } {
  const offsetMs = tzOffsetMinutes * 60_000;
  const dayMs = 86_400_000;

  const parseDateStartUtc = (ymd: string): number | null => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
    if (!m) return null;
    const utcMidnight = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 0, 0, 0, 0);
    return utcMidnight + offsetMs;
  };

  if (preset === "custom" && customFrom && customTo) {
    const startMs = parseDateStartUtc(customFrom);
    const endDayStart = parseDateStartUtc(customTo);
    if (startMs !== null && endDayStart !== null && endDayStart >= startMs) {
      const endMs = Math.min(endDayStart + dayMs - 1, nowMs + dayMs);
      const duration = Math.max(dayMs, endMs - startMs + 1);
      return { startMs, endMs, prevStartMs: startMs - duration, prevEndMs: startMs - 1 };
    }
  }

  const shiftedNow = new Date(nowMs - offsetMs);
  const localMidnightUtc = Date.UTC(
    shiftedNow.getUTCFullYear(),
    shiftedNow.getUTCMonth(),
    shiftedNow.getUTCDate(),
    0, 0, 0, 0,
  ) + offsetMs;

  const daysBack = preset === "today" ? 0 : preset === "7d" ? 6 : 29;
  const startMs = localMidnightUtc - daysBack * dayMs;
  const endMs = nowMs;
  const duration = Math.max(60_000, endMs - startMs);
  return { startMs, endMs, prevStartMs: startMs - duration, prevEndMs: startMs - 1 };
}

function pctRate(num: number, den: number): number | null {
  if (den <= 0) return null;
  return Math.round((num / den) * 1000) / 10;
}

function computeDelta(curr: number, prev: number): MetricDelta {
  const diff = curr - prev;
  if (prev === 0) return { diff, pct: curr === 0 ? 0 : null };
  return { diff, pct: Math.round(((curr - prev) / prev) * 1000) / 10 };
}

function summarizeSlice(
  events: FunnelEventRow[],
  checkouts: CheckoutRecord[],
  invoices: PaidInvoiceRecord[],
  trials: TrialRecord[],
): PeriodSummary {
  const visitors = new Set<string>();
  let ctaClicks = 0;
  for (const ev of events) {
    if (ev.event_type === "visit") visitors.add(ev.visitor_id);
    if (ev.event_type === "cta_click") {
      visitors.add(ev.visitor_id);
      ctaClicks += 1;
    }
  }
  const uniqueVisitors = visitors.size;
  const checkoutsStarted = checkouts.length;
  const trialsStarted = trials.length;
  const confirmedPurchases = invoices.length;
  let revenueUsdCents = 0;
  let revenueBrlCents = 0;
  for (const inv of invoices) {
    if (inv.currency === "brl") revenueBrlCents += inv.amountPaidCents;
    else revenueUsdCents += inv.amountPaidCents;
  }
  return {
    uniqueVisitors,
    ctaClicks,
    checkoutsStarted,
    trialsStarted,
    confirmedPurchases,
    revenueUsdCents,
    revenueBrlCents,
    conversionRates: {
      visitToClick: pctRate(ctaClicks, uniqueVisitors),
      clickToCheckout: pctRate(checkoutsStarted, ctaClicks),
      checkoutToPurchase: pctRate(confirmedPurchases, checkoutsStarted),
      visitToPurchase: pctRate(confirmedPurchases, uniqueVisitors),
    },
  };
}

export function aggregateSalesAnalytics(params: {
  preset: PeriodPreset;
  startMs: number;
  endMs: number;
  prevStartMs: number;
  prevEndMs: number;
  countryFilter: "ALL" | SalesCountry;
  currencyFilter: "ALL" | SalesCurrency;
  events: FunnelEventRow[];
  checkouts: CheckoutRecord[];
  invoices: PaidInvoiceRecord[];
  trials: TrialRecord[];
  updatedAt: string;
}): SalesAnalyticsPayload {
  const { startMs, endMs, prevStartMs, prevEndMs, countryFilter, currencyFilter } = params;
  const startSec = Math.floor(startMs / 1000);
  const endSec = Math.floor(endMs / 1000);
  const prevStartSec = Math.floor(prevStartMs / 1000);
  const prevEndSec = Math.floor(prevEndMs / 1000);

  const eventMatchesFilters = (ev: FunnelEventRow) => {
    const c: SalesCountry = ev.country === "BR" ? "BR" : "US";
    if (countryFilter !== "ALL" && c !== countryFilter) return false;
    if (currencyFilter === "brl" && c !== "BR") return false;
    if (currencyFilter === "usd" && c !== "US") return false;
    return true;
  };
  const stripeMatchesFilters = (row: { country: SalesCountry; currency: SalesCurrency }) => {
    if (countryFilter !== "ALL" && row.country !== countryFilter) return false;
    if (currencyFilter !== "ALL" && row.currency !== currencyFilter) return false;
    return true;
  };

  const currEvents: FunnelEventRow[] = [];
  const prevEvents: FunnelEventRow[] = [];
  for (const ev of params.events) {
    if (!eventMatchesFilters(ev)) continue;
    const t = Date.parse(ev.occurred_at);
    if (t >= startMs && t <= endMs) currEvents.push(ev);
    else if (t >= prevStartMs && t <= prevEndMs) prevEvents.push(ev);
  }

  const splitStripe = <T extends { createdSec: number; country: SalesCountry; currency: SalesCurrency }>(rows: T[]) => {
    const curr: T[] = [];
    const prev: T[] = [];
    for (const r of rows) {
      if (!stripeMatchesFilters(r)) continue;
      if (r.createdSec >= startSec && r.createdSec <= endSec) curr.push(r);
      else if (r.createdSec >= prevStartSec && r.createdSec <= prevEndSec) prev.push(r);
    }
    return { curr, prev };
  };

  const checkouts = splitStripe(params.checkouts);
  const invoices = splitStripe(params.invoices);
  const trials = splitStripe(params.trials);

  const current = summarizeSlice(currEvents, checkouts.curr, invoices.curr, trials.curr);
  const previous = summarizeSlice(prevEvents, checkouts.prev, invoices.prev, trials.prev);

  const channels: SalesChannel[] = ["instagram", "tiktok", "direct", "other"];
  const byChannel: ChannelBreakdownRow[] = channels.map((ch) => {
    const evs = currEvents.filter((e) => normalizeChannel(e.channel) === ch);
    const chks = checkouts.curr.filter((c) => c.channel === ch);
    const invs = invoices.curr.filter((i) => i.channel === ch);
    const s = summarizeSlice(evs, chks, invs, []);
    return {
      channel: ch,
      uniqueVisitors: s.uniqueVisitors,
      ctaClicks: s.ctaClicks,
      checkoutsStarted: s.checkoutsStarted,
      confirmedPurchases: s.confirmedPurchases,
      conversionRate: s.conversionRates.visitToPurchase,
      revenueUsdCents: s.revenueUsdCents,
      revenueBrlCents: s.revenueBrlCents,
    };
  });

  const countries: SalesCountry[] = ["BR", "US"];
  const byCountry: CountryBreakdownRow[] = countries.map((country) => {
    const evs = currEvents.filter((e) => (e.country === "BR" ? "BR" : "US") === country);
    const chks = checkouts.curr.filter((c) => c.country === country);
    const invs = invoices.curr.filter((i) => i.country === country);
    const trs = trials.curr.filter((t) => t.country === country);
    const s = summarizeSlice(evs, chks, invs, trs);
    return {
      country,
      uniqueVisitors: s.uniqueVisitors,
      ctaClicks: s.ctaClicks,
      checkoutsStarted: s.checkoutsStarted,
      trialsStarted: s.trialsStarted,
      confirmedPurchases: s.confirmedPurchases,
      conversionRate: s.conversionRates.visitToPurchase,
      revenueUsdCents: s.revenueUsdCents,
      revenueBrlCents: s.revenueBrlCents,
    };
  });

  const currencies: SalesCurrency[] = ["brl", "usd"];
  const byCurrency: CurrencyBreakdownRow[] = currencies.map((currency) => {
    const chks = checkouts.curr.filter((c) => c.currency === currency);
    const trs = trials.curr.filter((t) => t.currency === currency);
    const invs = invoices.curr.filter((i) => i.currency === currency);
    return {
      currency,
      checkoutsStarted: chks.length,
      trialsStarted: trs.length,
      confirmedPurchases: invs.length,
      revenueCents: invs.reduce((sum, i) => sum + i.amountPaidCents, 0),
    };
  });

  type CampaignAcc = {
    campaign: string;
    influencer: string | null;
    channel: SalesChannel;
    visitors: Set<string>;
    ctaClicks: number;
    checkoutsStarted: number;
    confirmedPurchases: number;
    revenueUsdCents: number;
    revenueBrlCents: number;
  };
  const campaignMap = new Map<string, CampaignAcc>();
  const getAcc = (campaign: string | null, influencer: string | null, channel: SalesChannel) => {
    if (!campaign && !influencer) return null;
    const label = campaign ?? "(Sem campanha)";
    const key = `${label}::${influencer ?? ""}::${channel}`;
    let acc = campaignMap.get(key);
    if (!acc) {
      acc = {
        campaign: label,
        influencer,
        channel,
        visitors: new Set(),
        ctaClicks: 0,
        checkoutsStarted: 0,
        confirmedPurchases: 0,
        revenueUsdCents: 0,
        revenueBrlCents: 0,
      };
      campaignMap.set(key, acc);
    }
    return acc;
  };

  for (const ev of currEvents) {
    const acc = getAcc(ev.utm_campaign, ev.influencer, normalizeChannel(ev.channel));
    if (!acc) continue;
    acc.visitors.add(ev.visitor_id);
    if (ev.event_type === "cta_click") acc.ctaClicks += 1;
  }
  for (const c of checkouts.curr) {
    const acc = getAcc(c.utm_campaign, c.influencer, c.channel);
    if (acc) acc.checkoutsStarted += 1;
  }
  for (const inv of invoices.curr) {
    const acc = getAcc(inv.utm_campaign, inv.influencer, inv.channel);
    if (!acc) continue;
    acc.confirmedPurchases += 1;
    if (inv.currency === "brl") acc.revenueBrlCents += inv.amountPaidCents;
    else acc.revenueUsdCents += inv.amountPaidCents;
  }

  const byCampaign: CampaignBreakdownRow[] = Array.from(campaignMap.values())
    .map((acc) => ({
      campaign: acc.campaign,
      influencer: acc.influencer,
      channel: acc.channel,
      uniqueVisitors: acc.visitors.size,
      ctaClicks: acc.ctaClicks,
      checkoutsStarted: acc.checkoutsStarted,
      confirmedPurchases: acc.confirmedPurchases,
      conversionRate: pctRate(acc.confirmedPurchases, acc.visitors.size),
      revenueUsdCents: acc.revenueUsdCents,
      revenueBrlCents: acc.revenueBrlCents,
    }))
    .sort((a, b) =>
      b.confirmedPurchases - a.confirmedPurchases ||
      b.checkoutsStarted - a.checkoutsStarted ||
      b.uniqueVisitors - a.uniqueVisitors
    );

  return {
    period: {
      preset: params.preset,
      start: new Date(startMs).toISOString(),
      end: new Date(endMs).toISOString(),
      previousStart: new Date(prevStartMs).toISOString(),
      previousEnd: new Date(prevEndMs).toISOString(),
    },
    filters: { country: countryFilter, currency: currencyFilter },
    current,
    previous,
    deltas: {
      uniqueVisitors: computeDelta(current.uniqueVisitors, previous.uniqueVisitors),
      ctaClicks: computeDelta(current.ctaClicks, previous.ctaClicks),
      checkoutsStarted: computeDelta(current.checkoutsStarted, previous.checkoutsStarted),
      trialsStarted: computeDelta(current.trialsStarted, previous.trialsStarted),
      confirmedPurchases: computeDelta(current.confirmedPurchases, previous.confirmedPurchases),
      revenueUsdCents: computeDelta(current.revenueUsdCents, previous.revenueUsdCents),
      revenueBrlCents: computeDelta(current.revenueBrlCents, previous.revenueBrlCents),
    },
    byChannel,
    byCountry,
    byCurrency,
    byCampaign,
    updatedAt: params.updatedAt,
  };
}