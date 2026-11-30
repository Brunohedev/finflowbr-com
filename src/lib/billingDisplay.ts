// Display-only helpers for the plans and confirmation screens.
// Actual prices, currencies and terms always come from Stripe through the backend.

export type BillingCountry = "US" | "BR";
export type BillingCurrency = "usd" | "brl";

export interface BillingRegion {
  country: BillingCountry;
  currency: BillingCurrency;
  locked: boolean;
  pending?: boolean;
  last_mismatch_at?: string | null;
}

export interface BillingQuote {
  plan: string;
  country: BillingCountry;
  currency: BillingCurrency;
  trial_seconds: number;
  skip_trial?: boolean;
  price_display: string;
  period_display: string;
  terms_version: string;
  terms_locale: "pt" | "en" | "es";
  terms_text: string;
}

/** Prices shown on the plan cards: reais only for Brazil, dollars otherwise. */
export const PLAN_PRICES: Record<BillingCurrency, Record<string, string>> = {
  usd: { mensal: "$29.90", semestral: "$187.86", anual: "$299.04" },
  brl: { mensal: "R$ 29,90", semestral: "R$ 187,86", anual: "R$ 299,04" },
};

export function currencyForDisplay(region: Pick<BillingRegion, "currency"> | null | undefined): BillingCurrency {
  return region?.currency === "brl" ? "brl" : "usd";
}

/** Message for a checkout response that did not open the card screen. */
export function checkoutMessage(code: string | null | undefined): string {
  switch (code) {
    case "region_required": return "Não foi possível definir o preço. Tente novamente.";
    case "location_required": return "O preço em reais vale apenas para acessos feitos do Brasil. O preço em dólares foi aplicado.";
    case "already_subscribed":
    case "checkout_already_completed": return "Você já tem uma assinatura ativa.";
    case "checkout_in_progress": return "Já existe um pagamento em andamento. Tente novamente em instantes.";
    case "activation_pending": return "Estamos confirmando seu cartão. Tente novamente em instantes.";
    case "under_review": return "Seu cadastro de pagamento está em análise. Fale com o suporte.";
    case "card_country_mismatch": return "O preço em reais exige cartão emitido no Brasil. Nenhuma assinatura foi criada.";
    case "card_invalid": return "Não foi possível confirmar o cartão. Nenhuma assinatura foi criada.";
    case "payment_failed": return "O cartão foi recusado. Nenhuma assinatura foi criada.";
    case "terms_changed":
    case "terms_outdated": return "As condições mudaram. Revise e confirme novamente.";
    case "locked": return "Você já tem uma assinatura; a moeda não pode ser alterada aqui.";
    default: return "Não foi possível iniciar o pagamento. Tente novamente.";
  }
}

export type ActivationView =
  | "open"
  | "waiting"
  | "country_mismatch"
  | "card_refused"
  | "under_review";

const RECENT_MS = 15 * 60 * 1000;

/** Reads the backend answer after the card screen. Only a confirmed subscription opens the app. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function readActivation(data: any, nowMs: number): ActivationView {
  if (data?.subscribed === true) return "open";
  if (data?.under_review === true || data?.activation === "under_review") return "under_review";
  if (data?.activation === "card_country_mismatch") return "country_mismatch";
  if (data?.activation === "card_invalid" || data?.activation === "payment_failed") return "card_refused";
  const region = data?.region as BillingRegion | null | undefined;
  if (region && region.pending === false) {
    const at = region.last_mismatch_at ? new Date(region.last_mismatch_at).getTime() : NaN;
    return nowMs - at < RECENT_MS ? "country_mismatch" : "card_refused";
  }
  return "waiting";
}