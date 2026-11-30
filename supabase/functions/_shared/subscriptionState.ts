// Pure billing rules shared by production functions and local tests.
// This module intentionally has no Deno, Stripe or Supabase imports.

export const TRIAL_DAYS = 3;
export const TRIAL_SECONDS = TRIAL_DAYS * 24 * 60 * 60;

export type Currency = "usd" | "brl";
export type Country = "US" | "BR";

/** The billing country decides the currency. Prices are independent; nothing is converted. */
export const COUNTRY_CURRENCY: Record<Country, Currency> = { US: "usd", BR: "brl" };

export function isCountry(value: unknown): value is Country {
  return value === "US" || value === "BR";
}

/**
 * Billing country from the connection IP country code: reais only for accesses from Brazil.
 * Everything else, including an unknown address, pays in dollars.
 */
export function countryFromIpCountry(code: unknown): Country {
  return typeof code === "string" && code.trim().toUpperCase() === "BR" ? "BR" : "US";
}

/** Rows stored before multi-currency existed default to USD. */
export function storedCurrency(value: unknown): Currency {
  return value === "brl" ? "brl" : "usd";
}

export type PlanId = "mensal" | "semestral" | "anual";

/** Legacy archived monthly-billed Semestral USD price kept only for recognizing historical rows. */
export const LEGACY_SEMESTRAL_USD_PRICE_ID = "price_1TFJDUETsKMFlYgfTeuJbIcE";

export const PLAN_CATALOG: Record<PlanId, {
  priceId: string;
  priceIds: Record<Currency, string>;
  lookupKeys: Record<Currency, string>;
  unitAmount: number;
  interval: "month" | "year";
  intervalCount: number;
  name: string;
}> = {
  mensal: {
    priceId: "price_1TFJCqETsKMFlYgf17AWyncm",
    priceIds: {
      usd: "price_1TFJCqETsKMFlYgf17AWyncm",
      brl: "price_1UhZOiETsKMFlYgflauGoHQ6",
    },
    lookupKeys: { usd: "finflow_mensal_usd", brl: "finflow_mensal_brl" },
    unitAmount: 2990,
    interval: "month",
    intervalCount: 1,
    name: "FinFlow Mensal",
  },
  semestral: {
    priceId: "price_1UhZOyETsKMFlYgfIHeDjBOi",
    priceIds: {
      usd: "price_1UhZOyETsKMFlYgfIHeDjBOi",
      brl: "price_1UhZOwETsKMFlYgfftd9qqwt",
    },
    lookupKeys: { usd: "finflow_semestral_usd", brl: "finflow_semestral_brl" },
    unitAmount: 18786,
    interval: "month",
    intervalCount: 6,
    name: "FinFlow Semestral",
  },
  anual: {
    priceId: "price_1TFJFDETsKMFlYgftrXoLKEq",
    priceIds: {
      usd: "price_1TFJFDETsKMFlYgftrXoLKEq",
      brl: "price_1UhZOxETsKMFlYgfgs9BOGnY",
    },
    lookupKeys: { usd: "finflow_anual_usd", brl: "finflow_anual_brl" },
    unitAmount: 29904,
    interval: "year",
    intervalCount: 1,
    name: "FinFlow Anual",
  },
};

export const PLAN_IDS = Object.keys(PLAN_CATALOG) as PlanId[];

export const PRICE_TO_PLAN: Record<string, PlanId> = {
  ...Object.fromEntries(
    PLAN_IDS.flatMap((plan) => [
      [PLAN_CATALOG[plan].priceIds.usd, plan],
      [PLAN_CATALOG[plan].priceIds.brl, plan],
    ]),
  ),
  [LEGACY_SEMESTRAL_USD_PRICE_ID]: "semestral",
} as Record<string, PlanId>;

export function lookupKeyFor(plan: PlanId, currency: Currency): string {
  return PLAN_CATALOG[plan].lookupKeys[currency];
}

export function planFromLookupKey(lookupKey: string | null | undefined): PlanId | null {
  if (!lookupKey) return null;
  return PLAN_IDS.find((id) =>
    PLAN_CATALOG[id].lookupKeys.usd === lookupKey || PLAN_CATALOG[id].lookupKeys.brl === lookupKey
  ) ?? null;
}

/** Why a Stripe Live price cannot be used for this plan and currency, or null when it matches exactly. */
// deno-lint-ignore no-explicit-any
export function checkPlanPrice(price: any, plan: PlanId, currency: Currency): string | null {
  const expected = PLAN_CATALOG[plan];
  if (!price || price.livemode !== true) return "not a live-mode price";
  if (price.active !== true) return "inactive";
  if (price.id !== expected.priceIds[currency]) return "unexpected price id";
  if (price.lookup_key !== expected.lookupKeys[currency]) return "wrong lookup key";
  if (price.currency !== currency) return "wrong currency";
  if (price.unit_amount !== expected.unitAmount) return "wrong amount";
  if (price.recurring?.interval !== expected.interval || price.recurring?.interval_count !== expected.intervalCount) {
    return "wrong interval";
  }
  return null;
}

export function isPlanId(value: unknown): value is PlanId {
  return typeof value === "string" && (PLAN_IDS as string[]).includes(value);
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function grantsAccess(status: string | null | undefined): boolean {
  return status === "active" || status === "trialing";
}

/** A subscription in one of these states blocks a second one, whatever its currency. */
export function holdsLiveSubscription(status: string | null | undefined): boolean {
  return status === "trialing" || status === "active" || status === "past_due" || status === "unpaid";
}

export function needsPaymentUpdate(status: string | null | undefined): boolean {
  return status === "past_due" || status === "unpaid" || status === "incomplete";
}

export type SubscriptionRow = {
  user_id: string;
  stripe_customer_id: string;
  stripe_subscription_id: string;
  status: string;
  plan: string | null;
  price_id: string | null;
  currency?: Currency | null;
  trial_end: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  cancel_at: string | null;
};

const toIso = (seconds: unknown): string | null =>
  typeof seconds === "number" && seconds > 0 ? new Date(seconds * 1000).toISOString() : null;

// deno-lint-ignore no-explicit-any
export function toSubscriptionRow(subscription: any, userId: string): SubscriptionRow {
  const item = subscription?.items?.data?.[0];
  const price = item?.price;
  const customerId = typeof subscription.customer === "string"
    ? subscription.customer
    : subscription.customer?.id;

  if (typeof subscription.id !== "string" || typeof customerId !== "string" || typeof subscription.status !== "string") {
    throw new Error("Invalid Stripe subscription");
  }

  return {
    user_id: userId,
    stripe_customer_id: customerId,
    stripe_subscription_id: subscription.id,
    status: subscription.status,
    plan: PRICE_TO_PLAN[price?.id] ?? planFromLookupKey(price?.lookup_key) ??
      (isPlanId(subscription.metadata?.plan) ? subscription.metadata.plan : null),
    price_id: typeof price?.id === "string" ? price.id : null,
    currency: price?.currency === "brl" ? "brl" : price?.currency === "usd" ? "usd" : null,
    trial_end: toIso(subscription.trial_end),
    current_period_end: toIso(subscription.current_period_end ?? item?.current_period_end),
    cancel_at_period_end: subscription.cancel_at_period_end === true,
    cancel_at: toIso(subscription.cancel_at),
  };
}

const statusRank = (status: string) => grantsAccess(status) ? 3 : needsPaymentUpdate(status) ? 2 : 1;

export function pickCurrentSubscription<T extends Pick<SubscriptionRow, "status" | "current_period_end">>(rows: T[]): T | null {
  if (rows.length === 0) return null;
  return [...rows].sort((a, b) =>
    statusRank(b.status) - statusRank(a.status) ||
    (b.current_period_end ?? "").localeCompare(a.current_period_end ?? "")
  )[0];
}

export type AccessSnapshot = {
  subscribed: boolean;
  status: string | null;
  plan: string | null;
  currency: Currency | null;
  subscription_id: string | null;
  subscription_end: string | null;
  trial_end: string | null;
  cancel_at_period_end: boolean;
  needs_payment_update: boolean;
};

export function accessSnapshot(rows: SubscriptionRow[]): AccessSnapshot {
  const current = pickCurrentSubscription(rows);
  if (!current) {
    return {
      subscribed: false,
      status: null,
      plan: null,
      currency: null,
      subscription_id: null,
      subscription_end: null,
      trial_end: null,
      cancel_at_period_end: false,
      needs_payment_update: false,
    };
  }

  return {
    subscribed: grantsAccess(current.status),
    status: current.status,
    plan: current.plan,
    currency: storedCurrency(current.currency),
    subscription_id: current.stripe_subscription_id,
    subscription_end: current.status === "trialing" ? current.trial_end : current.current_period_end,
    trial_end: current.trial_end,
    cancel_at_period_end: current.cancel_at_period_end || current.cancel_at !== null,
    needs_payment_update: needsPaymentUpdate(current.status),
  };
}

/** A stored state that says "open" but whose end date already passed must be re-read from Stripe. */
export function looksStale(rows: SubscriptionRow[], nowMs: number): boolean {
  const current = pickCurrentSubscription(rows);
  if (!current) return true;
  if (!grantsAccess(current.status)) return true;
  const end = current.status === "trialing" ? current.trial_end : current.current_period_end;
  return end !== null && new Date(end).getTime() <= nowMs;
}

/** Legacy metadata can supply identifiers, but never paid access without Stripe confirmation. */
export function inactiveSubscriptionSnapshot(customerId: string | null) {
  return {
    subscribed: false,
    plan: null,
    subscriptionId: null,
    subscriptionEnd: null,
    customerId,
  };
}

// Card check: reais require a card issued in Brazil; dollars accept a card from any country.
export type CardFailure =
  | "setup_not_succeeded" | "usage_not_off_session" | "not_a_card"
  | "wrong_customer" | "country_unknown" | "country_mismatch";

export type CardCheck =
  | { ok: true; cardCountry: string | null }
  | { ok: false; reason: CardFailure; cardCountry: string | null };

const refId = (value: unknown): string | null =>
  typeof value === "string" ? value
    : value && typeof value === "object" && "id" in value ? String((value as { id: unknown }).id) : null;

// deno-lint-ignore no-explicit-any
export function verifyCardSetup(input: { setupIntent: any; paymentMethod: any; customerId: string; country: Country }): CardCheck {
  const { setupIntent: intent, paymentMethod: method, customerId, country } = input;
  const raw = method?.card?.country;
  const cardCountry = typeof raw === "string" && raw.length === 2 ? raw.toUpperCase() : null;
  const fail = (reason: CardFailure): CardCheck => ({ ok: false, reason, cardCountry });

  if (!intent || intent.status !== "succeeded") return fail("setup_not_succeeded");
  if (intent.usage !== "off_session") return fail("usage_not_off_session");
  if (!method || method.type !== "card" || !method.card) return fail("not_a_card");
  if (refId(intent.customer) !== customerId || refId(method.customer) !== customerId) return fail("wrong_customer");
  if (country === "BR") {
    if (!cardCountry) return fail("country_unknown");
    if (cardCountry !== "BR") return fail("country_mismatch");
  }
  return { ok: true, cardCountry };
}

// Terms accepted before the card screen. Built from the live Stripe price and stored verbatim.
export const TERMS_VERSION = "2026-11-30.1";
export type TermsLocale = "pt" | "en" | "es";

export type TermsInput = {
  locale: TermsLocale;
  plan: PlanId;
  currency: Currency;
  unitAmount: number;
  interval: "month" | "year";
  intervalCount: number;
  trialSeconds: number;
};

export function formatPrice(unitAmount: number, currency: Currency): string {
  const fixed = (unitAmount / 100).toFixed(2);
  return currency === "brl" ? `R$ ${fixed.replace(".", ",")}` : `US$ ${fixed}`;
}

export function describePeriod(locale: TermsLocale, interval: "month" | "year", count: number): string {
  if (locale === "en") {
    if (count === 1) return interval === "month" ? "every month" : "every year";
    return `every ${count} ${interval === "month" ? "months" : "years"}`;
  }
  if (locale === "es") {
    if (count === 1) return interval === "month" ? "al mes" : "al año";
    return `cada ${count} ${interval === "month" ? "meses" : "años"}`;
  }
  if (count === 1) return interval === "month" ? "por mês" : "por ano";
  return `a cada ${count} ${interval === "month" ? "meses" : "anos"}`;
}

const PLAN_LABEL: Record<TermsLocale, Record<PlanId, string>> = {
  pt: { mensal: "Mensal", semestral: "Semestral", anual: "Anual" },
  en: { mensal: "Monthly", semestral: "Semiannual", anual: "Annual" },
  es: { mensal: "Mensual", semestral: "Semestral", anual: "Anual" },
};

const APPLE_PAY_NOTE: Record<TermsLocale, string> = {
  pt: "Se usar Apple Pay, a Apple cobra 1,00 pelo serviço. Adicionando o cartão manualmente, nada é cobrado.",
  en: "If you use Apple Pay, Apple charges 1.00 for the service. Adding your card manually is free of charge.",
  es: "Si usas Apple Pay, Apple cobra 1,00 por el servicio. Si agregas la tarjeta manualmente, no se cobra nada.",
};

export function checkoutNotice(locale: TermsLocale, terms: string): string {
  return `${APPLE_PAY_NOTE[locale]} ${terms}`.slice(0, 1200);
}

export function renderTerms(t: TermsInput): string {
  const price = formatPrice(t.unitAmount, t.currency);
  const period = describePeriod(t.locale, t.interval, t.intervalCount);
  const label = PLAN_LABEL[t.locale][t.plan];
  const days = t.trialSeconds / 86400;
  if (t.locale === "en") {
    return t.trialSeconds > 0
      ? `${label} plan: ${price} ${period}. You get ${days} free days and nothing is charged today. ` +
        `When the free period ends, ${price} is charged automatically to the card you provide, and the charge repeats ${period} until you cancel. ` +
        `Cancel any time before the free period ends to avoid being charged.`
      : `${label} plan: ${price} ${period}. There is no free period. ` +
        `${price} is charged to the card you provide as soon as the card is confirmed, and the charge repeats ${period} until you cancel.`;
  }
  if (t.locale === "es") {
    return t.trialSeconds > 0
      ? `Plan ${label}: ${price} ${period}. Tienes ${days} días gratis y no se cobra nada hoy. ` +
        `Al terminar el período gratuito, se cobrará ${price} automáticamente en la tarjeta informada, repitiéndose ${period} hasta que canceles. ` +
        `Cancela en cualquier momento antes de que termine el período gratuito para no pagar nada.`
      : `Plan ${label}: ${price} ${period}. No hay período gratuito. ` +
        `Se cobrará ${price} en la tarjeta informada en cuanto sea confirmada, repitiéndose ${period} hasta que canceles.`;
  }
  return t.trialSeconds > 0
    ? `Plano ${label}: ${price} ${period}. Você tem ${days} dias gratuitos e nada é cobrado hoje. ` +
      `Ao final do período gratuito, ${price} será cobrado automaticamente no cartão informado, e a cobrança se repete ${period} até você cancelar. ` +
      `Cancele a qualquer momento antes do fim do período gratuito para não ser cobrado.`
    : `Plano ${label}: ${price} ${period}. Não há período gratuito. ` +
      `${price} será cobrado no cartão informado assim que o cartão for confirmado, e a cobrança se repete ${period} até você cancelar.`;
}
