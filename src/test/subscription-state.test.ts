import { describe, expect, it } from "vitest";
import {
  LEGACY_SEMESTRAL_USD_PRICE_ID,
  PLAN_CATALOG,
  PRICE_TO_PLAN,
  TRIAL_SECONDS,
  accessSnapshot,
  checkPlanPrice,
  countryFromIpCountry,
  grantsAccess,
  holdsLiveSubscription,
  inactiveSubscriptionSnapshot,
  looksStale,
  renderTerms,
  storedCurrency,
  verifyCardSetup,
  type SubscriptionRow,
} from "../../supabase/functions/_shared/subscriptionState";

const row = (status: string): SubscriptionRow => ({
  user_id: "user",
  stripe_customer_id: "cus",
  stripe_subscription_id: `sub_${status}`,
  status,
  plan: "mensal",
  price_id: PLAN_CATALOG.mensal.priceId,
  trial_end: status === "trialing" ? "2026-11-30T12:00:00.000Z" : null,
  current_period_end: "2026-12-27T12:00:00.000Z",
  cancel_at_period_end: false,
  cancel_at: null,
});

describe("production subscription access", () => {
  it("keeps the trial at exactly 72 hours", () => {
    expect(TRIAL_SECONDS).toBe(259_200);
  });

  it.each(["active", "trialing"])("grants paid access for %s", (status) => {
    expect(grantsAccess(status)).toBe(true);
    expect(accessSnapshot([row(status)]).subscribed).toBe(true);
  });

  it.each(["canceled", "past_due", "unpaid", "incomplete", "incomplete_expired", "paused"])(
    "does not grant paid access for %s",
    (status) => {
      expect(grantsAccess(status)).toBe(false);
      expect(accessSnapshot([row(status)]).subscribed).toBe(false);
    },
  );

  it("ignores stale active metadata when Stripe has no active subscription", () => {
    const snapshot = inactiveSubscriptionSnapshot("cus_cancelled");
    expect(snapshot).toEqual({
      subscribed: false,
      plan: null,
      subscriptionId: null,
      subscriptionEnd: null,
      customerId: "cus_cancelled",
    });
  });

  it("uses the existing production price IDs without changing plans", () => {
    expect(PLAN_CATALOG.mensal.priceIds).toEqual({
      usd: "price_1TFJCqETsKMFlYgf17AWyncm",
      brl: "price_1UhZOiETsKMFlYgflauGoHQ6",
    });
    expect(PLAN_CATALOG.semestral.priceIds).toEqual({
      usd: "price_1UhZOyETsKMFlYgfIHeDjBOi",
      brl: "price_1UhZOwETsKMFlYgfftd9qqwt",
    });
    expect(PLAN_CATALOG.semestral.interval).toBe("month");
    expect(PLAN_CATALOG.semestral.intervalCount).toBe(6);
    expect(PLAN_CATALOG.anual.priceIds).toEqual({
      usd: "price_1TFJFDETsKMFlYgftrXoLKEq",
      brl: "price_1UhZOxETsKMFlYgfgs9BOGnY",
    });
    expect(PRICE_TO_PLAN[LEGACY_SEMESTRAL_USD_PRICE_ID]).toBe("semestral");
  });

  it("validates Stripe Live prices strictly against plan, currency, amount and interval", () => {
    expect(checkPlanPrice({
      id: PLAN_CATALOG.semestral.priceIds.brl,
      livemode: true,
      active: true,
      lookup_key: "finflow_semestral_brl",
      currency: "brl",
      unit_amount: 18786,
      recurring: { interval: "month", interval_count: 6 },
    }, "semestral", "brl")).toBeNull();

    expect(checkPlanPrice({
      id: PLAN_CATALOG.semestral.priceIds.usd,
      livemode: true,
      active: true,
      lookup_key: "finflow_semestral_usd",
      currency: "usd",
      unit_amount: 18786,
      recurring: { interval: "month", interval_count: 1 },
    }, "semestral", "usd")).toBe("wrong interval");

    expect(checkPlanPrice({
      id: PLAN_CATALOG.mensal.priceIds.brl,
      livemode: false,
      active: true,
      lookup_key: "finflow_mensal_brl",
      currency: "brl",
      unit_amount: 2990,
      recurring: { interval: "month", interval_count: 1 },
    }, "mensal", "brl")).toBe("not a live-mode price");
  });

  it("maps only BR IPs to BR and defaults everything else to US (USD)", () => {
    expect(countryFromIpCountry("BR")).toBe("BR");
    expect(countryFromIpCountry(" br ")).toBe("BR");
    expect(countryFromIpCountry("US")).toBe("US");
    expect(countryFromIpCountry("PT")).toBe("US");
    expect(countryFromIpCountry(null)).toBe("US");
    expect(storedCurrency("brl")).toBe("brl");
    expect(storedCurrency(null)).toBe("usd");
  });

  it("requires a Brazilian card for BRL billing and accepts any card country for USD", () => {
    const baseIntent = { status: "succeeded", usage: "off_session", customer: "cus_1" };
    const card = (country: string | null) => ({ type: "card", customer: "cus_1", card: { country } });

    expect(verifyCardSetup({ setupIntent: baseIntent, paymentMethod: card("BR"), customerId: "cus_1", country: "BR" }))
      .toEqual({ ok: true, cardCountry: "BR" });
    expect(verifyCardSetup({ setupIntent: baseIntent, paymentMethod: card("US"), customerId: "cus_1", country: "BR" }))
      .toEqual({ ok: false, reason: "country_mismatch", cardCountry: "US" });
    expect(verifyCardSetup({ setupIntent: baseIntent, paymentMethod: card(null), customerId: "cus_1", country: "BR" }))
      .toEqual({ ok: false, reason: "country_unknown", cardCountry: null });
    expect(verifyCardSetup({ setupIntent: baseIntent, paymentMethod: card("BR"), customerId: "cus_1", country: "US" }))
      .toEqual({ ok: true, cardCountry: "BR" });
    expect(verifyCardSetup({ setupIntent: baseIntent, paymentMethod: card("US"), customerId: "cus_1", country: "US" }))
      .toEqual({ ok: true, cardCountry: "US" });
  });

  it("renders accurate consent terms for BRL/USD and trial/direct modes", () => {
    const brlTrial = renderTerms({
      locale: "pt", plan: "semestral", currency: "brl", unitAmount: 18786,
      interval: "month", intervalCount: 6, trialSeconds: TRIAL_SECONDS,
    });
    expect(brlTrial).toContain("R$ 187,86 a cada 6 meses");
    expect(brlTrial).toContain("3 dias gratuitos (72 horas)");

    const usdDirect = renderTerms({
      locale: "en", plan: "semestral", currency: "usd", unitAmount: 18786,
      interval: "month", intervalCount: 6, trialSeconds: 0,
    });
    expect(usdDirect).toContain("US$ 187.86 every 6 months");
    expect(usdDirect).toContain("There is no free period");
  });

  it("treats live statuses and expired periods accurately", () => {
    expect(holdsLiveSubscription("past_due")).toBe(true);
    expect(holdsLiveSubscription("canceled")).toBe(false);
    expect(looksStale([row("active")], new Date("2026-12-28T00:00:00.000Z").getTime())).toBe(true);
    expect(looksStale([row("active")], new Date("2026-12-01T00:00:00.000Z").getTime())).toBe(false);
  });
});
