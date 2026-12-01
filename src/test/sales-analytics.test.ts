import { describe, expect, it } from "vitest";
import {
  aggregateSalesAnalytics,
  classifyChannel,
  resolvePeriodRange,
} from "../../supabase/functions/_shared/salesAnalytics";

describe("Sales analytics channel classification", () => {
  it("classifies Instagram, TikTok, direct and other sources accurately", () => {
    expect(classifyChannel({ utmSource: "instagram" })).toBe("instagram");
    expect(classifyChannel({ igsh: "abc123" })).toBe("instagram");
    expect(classifyChannel({ referrerHost: "l.instagram.com" })).toBe("instagram");
    expect(classifyChannel({ utmSource: "tiktok" })).toBe("tiktok");
    expect(classifyChannel({ ttclid: "xyz" })).toBe("tiktok");
    expect(classifyChannel({ referrerHost: "www.tiktok.com" })).toBe("tiktok");
    expect(classifyChannel({})).toBe("direct");
    expect(classifyChannel({ utmSource: "google" })).toBe("other");
    expect(classifyChannel({ referrerHost: "youtube.com" })).toBe("other");
  });
});

describe("Sales analytics period resolution and aggregation", () => {
  it("resolves custom period and exact preceding comparison window", () => {
    const r = resolvePeriodRange("custom", "2026-11-01", "2026-11-07", Date.UTC(2026, 11, 1), 180);
    expect(r.endMs).toBeGreaterThan(r.startMs);
    expect(r.prevEndMs).toBe(r.startMs - 1);
    expect(r.endMs - r.startMs).toBe(r.prevEndMs - r.prevStartMs);
  });

  it("aggregates funnel, separate USD/BRL revenue, country/currency filters, campaigns and zero PII", () => {
    const startMs = Date.UTC(2026, 10, 10, 0, 0, 0);
    const endMs = Date.UTC(2026, 10, 20, 0, 0, 0);
    const prevStartMs = Date.UTC(2026, 9, 31, 0, 0, 0);
    const prevEndMs = startMs - 1;

    const result = aggregateSalesAnalytics({
      preset: "custom",
      startMs,
      endMs,
      prevStartMs,
      prevEndMs,
      countryFilter: "ALL",
      currencyFilter: "ALL",
      updatedAt: "2026-11-20T00:00:00.000Z",
      events: [
        { occurred_at: "2026-11-12T10:00:00.000Z", event_type: "visit", visitor_id: "v1", channel: "instagram", utm_campaign: "nov_promo", influencer: "maria", country: "BR" },
        { occurred_at: "2026-11-12T10:01:00.000Z", event_type: "visit", visitor_id: "v1", channel: "instagram", utm_campaign: "nov_promo", influencer: "maria", country: "BR" },
        { occurred_at: "2026-11-12T10:02:00.000Z", event_type: "cta_click", visitor_id: "v1", channel: "instagram", utm_campaign: "nov_promo", influencer: "maria", country: "BR" },
        { occurred_at: "2026-11-13T10:00:00.000Z", event_type: "visit", visitor_id: "v2", channel: "tiktok", utm_campaign: "us_launch", influencer: "alex", country: "US" },
        { occurred_at: "2026-11-13T10:02:00.000Z", event_type: "cta_click", visitor_id: "v2", channel: "tiktok", utm_campaign: "us_launch", influencer: "alex", country: "US" },
        { occurred_at: "2026-11-05T10:00:00.000Z", event_type: "visit", visitor_id: "v_prev", channel: "direct", utm_campaign: null, influencer: null, country: "US" },
      ],
      checkouts: [
        { id: "cs_1", createdSec: Math.floor(Date.UTC(2026, 10, 12, 10, 5) / 1000), country: "BR", currency: "brl", channel: "instagram", utm_campaign: "nov_promo", influencer: "maria" },
        { id: "cs_2", createdSec: Math.floor(Date.UTC(2026, 10, 13, 10, 5) / 1000), country: "US", currency: "usd", channel: "tiktok", utm_campaign: "us_launch", influencer: "alex" },
      ],
      trials: [
        { id: "sub_t1", createdSec: Math.floor(Date.UTC(2026, 10, 12, 10, 6) / 1000), country: "BR", currency: "brl", channel: "instagram", utm_campaign: "nov_promo", influencer: "maria" },
      ],
      invoices: [
        { id: "in_1", createdSec: Math.floor(Date.UTC(2026, 10, 13, 10, 6) / 1000), amountPaidCents: 2990, currency: "usd", country: "US", channel: "tiktok", utm_campaign: "us_launch", influencer: "alex" },
        { id: "in_2", createdSec: Math.floor(Date.UTC(2026, 10, 15, 10, 6) / 1000), amountPaidCents: 2990, currency: "brl", country: "BR", channel: "instagram", utm_campaign: "nov_promo", influencer: "maria" },
        { id: "in_prev", createdSec: Math.floor(Date.UTC(2026, 10, 2, 10, 6) / 1000), amountPaidCents: 1990, currency: "usd", country: "US", channel: "direct", utm_campaign: null, influencer: null },
      ],
    });

    expect(result.current.uniqueVisitors).toBe(2);
    expect(result.current.ctaClicks).toBe(2);
    expect(result.current.checkoutsStarted).toBe(2);
    expect(result.current.trialsStarted).toBe(1);
    expect(result.current.confirmedPurchases).toBe(2);
    expect(result.current.revenueUsdCents).toBe(2990);
    expect(result.current.revenueBrlCents).toBe(2990);
    expect(result.current.conversionRates.visitToClick).toBe(100);
    expect(result.current.conversionRates.checkoutToPurchase).toBe(100);
    expect(result.previous.uniqueVisitors).toBe(1);
    expect(result.deltas.uniqueVisitors).toEqual({ diff: 1, pct: 100 });
    expect(result.byCampaign.map((c) => c.influencer)).toEqual(expect.arrayContaining(["maria", "alex"]));
    expect(JSON.stringify(result)).not.toContain("email");

    // Country filter isolates Brazil only
    const brOnly = aggregateSalesAnalytics({
      preset: "custom",
      startMs,
      endMs,
      prevStartMs,
      prevEndMs,
      countryFilter: "BR",
      currencyFilter: "ALL",
      updatedAt: "2026-11-20T00:00:00.000Z",
      events: [
        { occurred_at: "2026-11-12T10:00:00.000Z", event_type: "visit", visitor_id: "v1", channel: "instagram", utm_campaign: "nov_promo", influencer: "maria", country: "BR" },
        { occurred_at: "2026-11-13T10:00:00.000Z", event_type: "visit", visitor_id: "v2", channel: "tiktok", utm_campaign: "us_launch", influencer: "alex", country: "US" },
      ],
      checkouts: [],
      trials: [],
      invoices: [
        { id: "in_1", createdSec: Math.floor(Date.UTC(2026, 10, 13, 10, 6) / 1000), amountPaidCents: 2990, currency: "usd", country: "US", channel: "tiktok", utm_campaign: null, influencer: null },
        { id: "in_2", createdSec: Math.floor(Date.UTC(2026, 10, 15, 10, 6) / 1000), amountPaidCents: 2990, currency: "brl", country: "BR", channel: "instagram", utm_campaign: null, influencer: null },
      ],
    });
    expect(brOnly.current.uniqueVisitors).toBe(1);
    expect(brOnly.current.revenueBrlCents).toBe(2990);
    expect(brOnly.current.revenueUsdCents).toBe(0);
  });
});