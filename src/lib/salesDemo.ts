export type DemoCategory = "essentials" | "wants";
export type DemoSource = "initial" | "bank" | "voice";

export interface DemoExpense {
  id: string;
  name: string;
  amount: number;
  category: DemoCategory;
  source: DemoSource;
  transcript?: string;
}

export interface SimulatedBankTx {
  id: string;
  merchant: string;
  amount: number;
  suggestedCategory: DemoCategory;
}

export interface ProgressionPoint {
  years: number;
  label: string;
  total: number;
  contributed: number;
  earnings: number;
}

export const DEMO_BANKS = ["Chase (Demo)", "Bank of America (Demo)", "Wells Fargo (Demo)"] as const;

export const INITIAL_DEMO_EXPENSES: DemoExpense[] = [
  { id: "init-1", name: "Aluguel", amount: 1200, category: "essentials", source: "initial" },
  { id: "init-2", name: "Supermercado", amount: 260, category: "essentials", source: "bank" },
  { id: "init-3", name: "Restaurante", amount: 95, category: "wants", source: "bank" },
];

export const BANK_TX_QUEUE: SimulatedBankTx[] = [
  { id: "bank-1", merchant: "Whole Foods Market", amount: 64, suggestedCategory: "essentials" },
  { id: "bank-2", merchant: "Chipotle Grill", amount: 19, suggestedCategory: "wants" },
  { id: "bank-3", merchant: "Shell Posto", amount: 48, suggestedCategory: "essentials" },
  { id: "bank-4", merchant: "Target", amount: 52, suggestedCategory: "wants" },
  { id: "bank-5", merchant: "CVS Farmácia", amount: 31, suggestedCategory: "essentials" },
];

export const VOICE_PRESETS = [
  "Gastei 25 no mercado",
  "Gastei 42 no restaurante",
  "Gastei 18 no Uber",
] as const;

export const PROGRESSION_HORIZONS = [1, 5, 10, 20] as const;

export const RATE_PRESETS = [
  { label: "Conservador", rate: 0.06 },
  { label: "Moderado", rate: 0.08 },
  { label: "Crescimento", rate: 0.1 },
] as const;

export function formatUsd(value: number, withDecimals = false): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: withDecimals ? 2 : 0,
    maximumFractionDigits: withDecimals ? 2 : 0,
  }).format(safe);
}

export function sanitizeIncome(raw: string | number): number {
  const parsed = typeof raw === "number" ? raw : Number(String(raw).replace(/[^0-9.]/g, ""));
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.min(500000, Math.round(parsed));
}

export function rebalanceFromReserve(
  nextReservePct: number,
  currentEssentialsPct: number,
  currentWantsPct: number,
): { essentialsPct: number; wantsPct: number; reservePct: number } {
  const reservePct = Math.max(0, Math.min(80, Math.round(nextReservePct)));
  const spendPool = 100 - reservePct;
  const currentSpend = currentEssentialsPct + currentWantsPct;
  const essentialsRatio = currentSpend > 0 ? currentEssentialsPct / currentSpend : 0.625;
  const essentialsPct = Math.round(spendPool * essentialsRatio);
  const wantsPct = Math.max(0, spendPool - essentialsPct);
  return { essentialsPct, wantsPct, reservePct };
}

export function rebalanceCategory(nextPct: number, otherPct: number): number {
  const safe = Math.max(0, Math.min(100, Math.round(nextPct)));
  return Math.min(safe, Math.max(0, 100 - Math.round(otherPct)));
}

const ESSENTIALS_KEYWORDS = [
  "mercado", "supermercado", "aluguel", "luz", "agua", "água", "internet",
  "gasolina", "posto", "farmacia", "farmácia", "transporte", "uber", "conta", "saude", "saúde",
];

export function parseVoiceExpense(
  rawPhrase: string,
): { ok: true; name: string; amount: number; category: DemoCategory } | { ok: false; error: string } {
  const phrase = rawPhrase.trim();
  if (!phrase) return { ok: false, error: "Diga ou escreva um gasto, por exemplo: Gastei 25 no mercado." };

  const match = phrase.match(/(\d+(?:[.,]\d{1,2})?)/);
  if (!match?.[1]) return { ok: false, error: "Inclua um valor numérico, por exemplo: Gastei 25 no mercado." };

  const amount = Number(match[1].replace(",", "."));
  if (!Number.isFinite(amount) || amount <= 0 || amount > 50000) {
    return { ok: false, error: "Informe um valor entre $1 e $50,000." };
  }

  const cleaned = phrase
    .replace(/^(gastei|paguei|comprei|foi|deu)\s+/i, "")
    .replace(match[1], "")
    .replace(/\b(dolares|dólares|reais|em|no|na|nos|nas|de|do|da|com|pro|pra|para)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

  const name = cleaned
    ? cleaned.charAt(0).toUpperCase() + cleaned.slice(1, 36)
    : "Despesa por áudio";

  const lower = phrase.toLowerCase();
  const category: DemoCategory = ESSENTIALS_KEYWORDS.some((kw) => lower.includes(kw))
    ? "essentials"
    : "wants";

  return { ok: true, name, amount: Math.round(amount * 100) / 100, category };
}

export function calculateProgression(
  monthlyAmount: number,
  annualRate: number,
  years: number,
): ProgressionPoint {
  const safeMonthly = Math.max(0, Number.isFinite(monthlyAmount) ? monthlyAmount : 0);
  const safeYears = Math.max(1, Math.round(years));
  const months = safeYears * 12;
  const contributed = safeMonthly * months;
  const monthlyRate = Math.max(0, annualRate) / 12;
  const rawTotal =
    monthlyRate === 0
      ? contributed
      : safeMonthly * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate);
  const total = Math.round(rawTotal);
  return {
    years: safeYears,
    label: safeYears === 1 ? "1 ano" : `${safeYears} anos`,
    total,
    contributed: Math.round(contributed),
    earnings: Math.max(0, total - Math.round(contributed)),
  };
}