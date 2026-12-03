import { useEffect, useState } from "react";
import {
  ArrowRight, Car, CheckCircle2, Home, PiggyBank, Play,
  RotateCcw, ShoppingBag, ShoppingCart, Utensils, Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Slider } from "@/components/ui/slider";
import {
  formatUsd, rebalanceCategory, rebalanceFromReserve, sanitizeIncome,
  type DemoCategory,
} from "@/lib/salesDemo";

interface SalesBudgetSimProps {
  income: number;
  essentialsPct: number;
  wantsPct: number;
  onIncomeChange: (v: number) => void;
  onSplitChange: (essentialsPct: number, wantsPct: number) => void;
  onGoBank: () => void;
  onGoFuture: () => void;
}

const SIM_ITEMS: { name: string; icon: typeof Home; category: DemoCategory; weight: number }[] = [
  { name: "Aluguel", icon: Home, category: "essentials", weight: 0.6 },
  { name: "Mercado", icon: ShoppingCart, category: "essentials", weight: 0.225 },
  { name: "Transporte", icon: Car, category: "essentials", weight: 0.175 },
  { name: "Restaurantes", icon: Utensils, category: "wants", weight: 0.583 },
  { name: "Compras e lazer", icon: ShoppingBag, category: "wants", weight: 0.417 },
];

const SIM_STEPS = [
  { key: "income", duration: 950 },
  { key: "expenses", duration: 2200 },
  { key: "calc", duration: 1100 },
  { key: "reserve", duration: 1400 },
  { key: "done", duration: 0 },
] as const;

export function SalesBudgetSim({
  income, essentialsPct, wantsPct, onIncomeChange, onSplitChange, onGoBank, onGoFuture,
}: SalesBudgetSimProps) {
  const [started, setStarted] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [visibleExpenses, setVisibleExpenses] = useState(0);
  const [progress, setProgress] = useState(0);

  const reservePct = Math.max(0, 100 - essentialsPct - wantsPct);
  const essentialsTotal = (income * essentialsPct) / 100;
  const wantsTotal = (income * wantsPct) / 100;
  const remaining = (income * reservePct) / 100;

  const resetSim = () => { setStepIdx(0); setVisibleExpenses(0); setProgress(0); };
  const startSim = () => { resetSim(); setStarted(true); };

  useEffect(() => {
    if (!started) return;
    const step = SIM_STEPS[stepIdx];
    if (!step || step.key === "done") return;

    if (step.key === "expenses") {
      setVisibleExpenses(0);
      const perItem = step.duration / SIM_ITEMS.length;
      const iv = setInterval(() => setVisibleExpenses((v) => (v >= SIM_ITEMS.length ? v : v + 1)), perItem);
      const tm = setTimeout(() => setStepIdx((i) => i + 1), step.duration + 150);
      return () => { clearInterval(iv); clearTimeout(tm); };
    }

    if (step.key === "reserve") {
      setProgress(0);
      const t0 = Date.now();
      const iv = setInterval(() => {
        const pct = Math.min(100, ((Date.now() - t0) / step.duration) * 100);
        setProgress(pct);
        if (pct >= 100) clearInterval(iv);
      }, 40);
      const tm = setTimeout(() => setStepIdx((i) => i + 1), step.duration + 150);
      return () => { clearInterval(iv); clearTimeout(tm); };
    }

    const tm = setTimeout(() => setStepIdx((i) => i + 1), step.duration);
    return () => clearTimeout(tm);
  }, [started, stepIdx]);

  const isDone = started && SIM_STEPS[stepIdx]?.key === "done";

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="space-y-5">
        <div>
          <p className="sales-eyebrow text-xs uppercase text-primary">Passo 1 · Defina sua sobra primeiro</p>
          <h3 className="mt-2 font-heading text-2xl font-medium">Escolha quanto quer que sobre no mês.</h3>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Ajuste sua renda e a sobra desejada. O FinFlow mantém o resto dentro da linha — sem cortar o que você gosta — e o dinheiro sobra por regra.
          </p>
        </div>

        <div>
          <label htmlFor="sales-demo-income" className="mb-1.5 block text-xs font-medium text-muted-foreground">Renda mensal (USD)</label>
          <Input
            id="sales-demo-income"
            type="number"
            min={0}
            max={500000}
            value={income}
            onChange={(e) => { onIncomeChange(sanitizeIncome(e.target.value)); setStarted(false); }}
            className="border-border bg-background text-base font-medium"
          />
        </div>

        <div className="rounded-xl border border-primary/40 bg-primary/10 p-4">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-semibold text-primary">Quero que sobre por mês</span>
            <span className="font-heading text-base font-semibold text-primary">
              {formatUsd(remaining)} <span className="text-xs font-normal text-primary/80">· {Math.round(reservePct)}%</span>
            </span>
          </div>
          <Slider
            aria-label="Porcentagem que quero que sobre"
            value={[Math.round(reservePct)]}
            min={0}
            max={70}
            step={1}
            onValueChange={(v) => {
              const next = rebalanceFromReserve(v[0] ?? 0, essentialsPct, wantsPct);
              onSplitChange(next.essentialsPct, next.wantsPct);
              setStarted(false);
            }}
          />
        </div>

        <div className="space-y-4">
          <div>
            <div className="mb-1.5 flex justify-between text-xs">
              <span className="font-medium">Essenciais (moradia, mercado, contas)</span>
              <span className="text-muted-foreground">{formatUsd(essentialsTotal)} · {Math.round(essentialsPct)}%</span>
            </div>
            <Slider
              aria-label="Limite de Essenciais"
              value={[Math.round(essentialsPct)]}
              min={0}
              max={100}
              step={1}
              onValueChange={(v) => {
                onSplitChange(rebalanceCategory(v[0] ?? 0, wantsPct), wantsPct);
                setStarted(false);
              }}
            />
          </div>
          <div>
            <div className="mb-1.5 flex justify-between text-xs">
              <span className="font-medium text-accent">Desejos (restaurantes, lazer, compras)</span>
              <span className="text-muted-foreground">{formatUsd(wantsTotal)} · {Math.round(wantsPct)}%</span>
            </div>
            <Slider
              aria-label="Limite de Desejos"
              value={[Math.round(wantsPct)]}
              min={0}
              max={100}
              step={1}
              onValueChange={(v) => {
                onSplitChange(essentialsPct, rebalanceCategory(v[0] ?? 0, essentialsPct));
                setStarted(false);
              }}
            />
          </div>
        </div>

        <Button onClick={startSim} disabled={income <= 0} className="w-full rounded-full">
          <Play className="h-4 w-4" /> Rodar simulação do mês
        </Button>
      </div>

      <div className="flex flex-col justify-between rounded-2xl border border-border bg-background/80 p-5">
        {!started ? (
          <div className="my-auto space-y-5 py-4">
            <p className="sales-eyebrow text-xs uppercase text-muted-foreground">Prévia da sua linha mensal</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-border bg-card p-3.5">
                <p className="text-xs text-muted-foreground">Essenciais</p>
                <p className="mt-1 font-heading text-xl font-semibold">{formatUsd(essentialsTotal)}</p>
              </div>
              <div className="rounded-xl border border-border bg-card p-3.5">
                <p className="text-xs text-muted-foreground">Desejos sem culpa</p>
                <p className="mt-1 font-heading text-xl font-semibold text-accent">{formatUsd(wantsTotal)}</p>
              </div>
            </div>
            <div className="rounded-xl border border-primary/40 bg-primary/10 p-4">
              <p className="text-xs text-primary">Sobra garantida ao seguir a linha</p>
              <p className="mt-1 font-heading text-3xl font-semibold text-primary">{formatUsd(remaining)}</p>
              <p className="mt-1 text-xs text-muted-foreground">Clique em “Rodar simulação do mês” para ver a renda entrar, as contas caírem e a reserva encher.</p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-xl border border-border bg-card p-3.5 animate-in fade-in slide-in-from-top-2 duration-300">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/15 text-primary"><Wallet className="h-4 w-4" /></span>
                <div><p className="text-[11px] text-muted-foreground">Renda mensal</p><p className="font-heading text-base font-semibold">{formatUsd(income)}</p></div>
              </div>
              <CheckCircle2 className="h-4 w-4 text-primary" />
            </div>

            {stepIdx >= 1 && (
              <div className="space-y-2 animate-in fade-in duration-300">
                {(["essentials", "wants"] as DemoCategory[]).map((cat) => {
                  const items = SIM_ITEMS.slice(0, visibleExpenses).filter((e) => e.category === cat);
                  if (items.length === 0) return null;
                  const catTotal = cat === "essentials" ? essentialsTotal : wantsTotal;
                  const catPct = cat === "essentials" ? essentialsPct : wantsPct;
                  return (
                    <div key={cat} className="rounded-xl border border-border bg-card p-3 space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className={cat === "wants" ? "font-semibold text-accent" : "font-semibold text-foreground"}>
                          {cat === "essentials" ? "Essenciais" : "Desejos"} · {Math.round(catPct)}%
                        </span>
                        <span className="font-semibold text-destructive">- {formatUsd(catTotal)}</span>
                      </div>
                      {items.map((item) => {
                        const Icon = item.icon;
                        return (
                          <div key={item.name} className="flex items-center justify-between text-xs animate-in fade-in slide-in-from-left-2 duration-200">
                            <span className="flex items-center gap-2 text-muted-foreground"><Icon className="h-3.5 w-3.5" />{item.name}</span>
                            <span>- {formatUsd(catTotal * item.weight)}</span>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            )}

            {stepIdx >= 2 && (
              <div className="rounded-xl border border-primary/40 bg-primary/10 p-3.5 animate-in fade-in zoom-in-95 duration-300">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Dinheiro Restante Este Mês</span>
                  <span className="font-semibold text-primary">{Math.round(reservePct)}% Reserva</span>
                </div>
                <p className="mt-0.5 font-heading text-2xl font-semibold text-primary">{formatUsd(remaining)}</p>
              </div>
            )}

            {stepIdx >= 3 && (
              <div className="rounded-xl border border-border bg-card p-3.5 space-y-2 animate-in fade-in duration-300">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/15 text-primary"><PiggyBank className="h-4 w-4" /></span>
                  <div className="flex-1"><p className="text-[11px] text-muted-foreground">Enviando para a Reserva</p><p className="font-heading text-sm font-semibold">{formatUsd((remaining * progress) / 100)}</p></div>
                  {isDone && <CheckCircle2 className="h-4 w-4 text-primary" />}
                </div>
                <Progress value={progress} className="h-2" />
              </div>
            )}

            {isDone && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button variant="outline" size="sm" onClick={() => { setStarted(false); resetSim(); }} className="rounded-full"><RotateCcw className="h-3.5 w-3.5" /> Ajustar</Button>
                <Button size="sm" onClick={onGoBank} className="rounded-full">Testar banco e áudio <ArrowRight className="h-3.5 w-3.5" /></Button>
                <Button variant="ghost" size="sm" onClick={onGoFuture} className="rounded-full">Ver com os anos</Button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}