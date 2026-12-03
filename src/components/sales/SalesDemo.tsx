import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Landmark, RotateCcw, Target, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  INITIAL_DEMO_EXPENSES, RATE_PRESETS, calculateProgression, formatUsd, type DemoExpense,
} from "@/lib/salesDemo";
import { SalesBudgetSim } from "./SalesBudgetSim";
import { SalesBankVoiceDemo } from "./SalesBankVoiceDemo";
import { SalesProgressionDemo } from "./SalesProgressionDemo";

type DemoTab = "budget" | "bank" | "future";

const TABS: { id: DemoTab; shortLabel: string; label: string; icon: typeof Target }[] = [
  { id: "budget", shortLabel: "1. Meta", label: "1. Meta e simulação", icon: Target },
  { id: "bank", shortLabel: "2. Banco", label: "2. Banco e áudio", icon: Landmark },
  { id: "future", shortLabel: "3. Anos", label: "3. Com os anos", icon: TrendingUp },
];

export function SalesDemo({ plansPath }: { plansPath: string }) {
  const [tab, setTab] = useState<DemoTab>("budget");
  const [income, setIncome] = useState(4000);
  const [essentialsPct, setEssentialsPct] = useState(50);
  const [wantsPct, setWantsPct] = useState(30);
  const [expenses, setExpenses] = useState<DemoExpense[]>(INITIAL_DEMO_EXPENSES);
  const [monthlyOverride, setMonthlyOverride] = useState<number | null>(null);
  const [rateIndex, setRateIndex] = useState(1);

  const reservePct = Math.max(0, 100 - essentialsPct - wantsPct);
  const essentialsLimit = Math.round((income * essentialsPct) / 100);
  const wantsLimit = Math.round((income * wantsPct) / 100);
  const reserveTarget = Math.round((income * reservePct) / 100);
  const totalSpent = expenses.reduce((s, e) => s + e.amount, 0);
  const remainingToSpend = essentialsLimit + wantsLimit - totalSpent;
  const futureMonthly = monthlyOverride ?? reserveTarget;
  const activeRate = (RATE_PRESETS[rateIndex] ?? RATE_PRESETS[1]).rate;
  const twentyYearTotal = calculateProgression(futureMonthly, activeRate, 20).total;

  const handleResetAll = () => {
    setIncome(4000);
    setEssentialsPct(50);
    setWantsPct(30);
    setExpenses(INITIAL_DEMO_EXPENSES);
    setMonthlyOverride(null);
    setRateIndex(1);
  };

  const handleAddExpense = (expense: Omit<DemoExpense, "id">) => {
    setExpenses((prev) => [{ ...expense, id: `exp-${Date.now()}-${prev.length}` }, ...prev]);
  };

  const handleRemoveExpense = (id: string) => {
    setExpenses((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div id="demonstracao" className="scroll-mt-24 rounded-[1.75rem] border border-border bg-card shadow-2xl shadow-primary/10">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div className="flex items-center gap-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-primary" />
          <p className="sales-eyebrow text-xs uppercase text-muted-foreground">Mini experiência FinFlow · dados fictícios</p>
        </div>
        <button
          type="button"
          onClick={handleResetAll}
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reiniciar demo
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2 border-b border-border bg-background/50 px-5 py-3.5 text-left">
        <div>
          <p className="text-[11px] text-muted-foreground">Sobra garantida</p>
          <p className="font-heading text-lg font-semibold text-primary sm:text-2xl">{formatUsd(reserveTarget)}</p>
        </div>
        <div>
          <p className="text-[11px] text-muted-foreground">Livre p/ gastar</p>
          <p className={`font-heading text-lg font-semibold sm:text-2xl ${remainingToSpend < 0 ? "text-destructive" : "text-foreground"}`}>
            {formatUsd(remainingToSpend)}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-muted-foreground">Em 20 anos (est.)</p>
          <p className="font-heading text-lg font-semibold text-accent sm:text-2xl">
            {formatUsd(twentyYearTotal)}
          </p>
        </div>
      </div>

      <div role="tablist" aria-label="Passos da demonstração interativa" className="grid grid-cols-3 gap-1.5 border-b border-border p-3 sm:p-4">
        {TABS.map(({ id, shortLabel, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(id)}
              className={`flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2.5 text-xs font-medium transition-colors sm:text-sm ${
                active ? "bg-primary text-primary-foreground" : "bg-secondary/60 text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="hidden h-4 w-4 shrink-0 sm:block" />
              <span className="sm:hidden">{shortLabel}</span>
              <span className="hidden sm:inline">{label}</span>
            </button>
          );
        })}
      </div>

      <div className="p-5 sm:p-7">
        {tab === "budget" && (
          <SalesBudgetSim
            income={income}
            essentialsPct={essentialsPct}
            wantsPct={wantsPct}
            onIncomeChange={(v) => { setIncome(v); setMonthlyOverride(null); }}
            onSplitChange={(e, w) => { setEssentialsPct(e); setWantsPct(w); setMonthlyOverride(null); }}
            onGoBank={() => setTab("bank")}
            onGoFuture={() => setTab("future")}
          />
        )}
        {tab === "bank" && (
          <SalesBankVoiceDemo
            essentialsLimit={essentialsLimit}
            wantsLimit={wantsLimit}
            reserveTarget={reserveTarget}
            expenses={expenses}
            onAddExpense={handleAddExpense}
            onRemoveExpense={handleRemoveExpense}
          />
        )}
        {tab === "future" && (
          <SalesProgressionDemo
            monthlySavings={futureMonthly}
            rateIndex={rateIndex}
            onRateIndexChange={setRateIndex}
            onMonthlySavingsOverride={setMonthlyOverride}
          />
        )}
      </div>

      <div className="flex flex-col items-start justify-between gap-3 border-t border-border bg-background/60 px-5 py-4 sm:flex-row sm:items-center">
        <p className="text-xs text-muted-foreground">Gostou de testar? Use com seus números reais nos próximos 3 dias grátis.</p>
        <Button asChild size="sm" className="rounded-full px-5">
          <Link to={plansPath}>Começar 3 dias grátis <ArrowRight className="h-3.5 w-3.5" /></Link>
        </Button>
      </div>
    </div>
  );
}
