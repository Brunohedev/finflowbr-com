import { useEffect, useRef, useState } from "react";
import { Mic, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  VOICE_PRESETS, formatUsd, parseVoiceExpense,
  type DemoExpense,
} from "@/lib/salesDemo";

import { SalesBankVideo } from "./SalesBankVideo";

interface SalesBankVoiceDemoProps {
  essentialsLimit: number;
  wantsLimit: number;
  reserveTarget: number;
  expenses: DemoExpense[];
  onAddExpense: (expense: Omit<DemoExpense, "id">) => void;
  onRemoveExpense: (id: string) => void;
}

export function SalesBankVoiceDemo({
  essentialsLimit, wantsLimit, reserveTarget, expenses, onAddExpense, onRemoveExpense,
}: SalesBankVoiceDemoProps) {
  const [voiceInput, setVoiceInput] = useState("");
  const [listeningPhrase, setListeningPhrase] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [voiceSuccess, setVoiceSuccess] = useState<string | null>(null);
  const timersRef = useRef<number[]>([]);

  useEffect(() => () => { timersRef.current.forEach((id) => window.clearTimeout(id)); }, []);

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  };

  const essentialsSpent = expenses.filter((e) => e.category === "essentials").reduce((s, e) => s + e.amount, 0);
  const wantsSpent = expenses.filter((e) => e.category === "wants").reduce((s, e) => s + e.amount, 0);
  const spendPool = essentialsLimit + wantsLimit;
  const totalSpent = essentialsSpent + wantsSpent;
  const remainingToSpend = spendPool - totalSpent;
  const dailyAllowance = Math.max(0, Math.round(remainingToSpend / 15));

  const triggerVoicePhrase = (phrase: string) => {
    setVoiceError(null);
    setVoiceSuccess(null);
    const parsed = parseVoiceExpense(phrase);
    if ("error" in parsed) { setVoiceError(parsed.error); return; }
    setListeningPhrase(phrase);
    schedule(() => {
      onAddExpense({
        name: parsed.name,
        amount: parsed.amount,
        category: parsed.category,
        source: "voice",
        transcript: phrase,
      });
      setListeningPhrase(null);
      setVoiceInput("");
      setVoiceSuccess(`${parsed.name} (${formatUsd(parsed.amount, parsed.amount % 1 !== 0)}) salvo em ${parsed.category === "essentials" ? "Essenciais" : "Desejos"}.`);
    }, 650);
  };

  const renderBar = (label: string, spent: number, limit: number, accent?: boolean) => {
    const pct = limit > 0 ? Math.min(100, Math.round((spent / limit) * 100)) : 0;
    const over = spent > limit;
    return (
      <div key={label}>
        <div className="mb-1 flex justify-between text-xs">
          <span className={accent ? "font-medium text-accent" : "font-medium"}>{label}</span>
          <span className={over ? "font-semibold text-destructive" : "text-muted-foreground"}>
            {formatUsd(spent)} de {formatUsd(limit)}
          </span>
        </div>
        <div className="h-2 rounded-full bg-muted">
          <div
            className={`h-2 rounded-full transition-all duration-300 ${over ? "bg-destructive" : accent ? "bg-accent" : "bg-primary"}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-2">
        <SalesBankVideo />

        <div className="rounded-2xl border border-border bg-background/80 p-5 space-y-4">
          <p className="sales-eyebrow flex items-center gap-2 text-xs uppercase text-primary"><Mic className="h-3.5 w-3.5" />Registrar por áudio</p>
          <p className="text-sm text-muted-foreground">Prefere não conectar banco? Toque em um exemplo ou escreva o que falaria no microfone.</p>
          <div className="flex flex-wrap gap-2">
            {VOICE_PRESETS.map((phrase) => (
              <button
                key={phrase}
                type="button"
                disabled={Boolean(listeningPhrase)}
                onClick={() => triggerVoicePhrase(phrase)}
                className="rounded-full border border-border bg-card px-3 py-1.5 text-xs text-foreground transition-colors hover:border-primary/60 hover:text-primary disabled:opacity-50"
              >
                “{phrase}”
              </button>
            ))}
          </div>
          <form
            className="flex gap-2"
            onSubmit={(e) => { e.preventDefault(); triggerVoicePhrase(voiceInput); }}
          >
            <Input
              aria-label="Simular frase de áudio"
              placeholder="Ex: Gastei 35 na farmácia"
              value={voiceInput}
              onChange={(e) => { setVoiceInput(e.target.value); setVoiceError(null); }}
              className="border-border bg-card text-sm"
            />
            <Button type="submit" disabled={Boolean(listeningPhrase)} className="shrink-0 rounded-full px-4">
              <Mic className="h-4 w-4" /> Falar
            </Button>
          </form>
          {listeningPhrase && (
            <div className="flex items-center gap-3 rounded-xl border border-primary/40 bg-primary/10 px-3 py-2 text-xs text-primary">
              <span className="flex h-4 items-end gap-0.5" aria-hidden>
                {[50, 100, 65, 90, 45].map((h, i) => <span key={i} className="w-1 animate-pulse rounded-full bg-primary" style={{ height: `${h}%` }} />)}
              </span>
              <span>Ouvindo “{listeningPhrase}”...</span>
            </div>
          )}
          {voiceError && <p className="text-xs text-destructive">{voiceError}</p>}
          {voiceSuccess && !listeningPhrase && <p className="text-xs text-primary">{voiceSuccess}</p>}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-background/80 p-5 space-y-4">
          <p className="sales-eyebrow text-xs uppercase text-muted-foreground">Sua linha em tempo real</p>
          <div className="space-y-3.5">
            {renderBar("Essenciais", essentialsSpent, essentialsLimit)}
            {renderBar("Desejos", wantsSpent, wantsLimit, true)}
          </div>
          <p className={`rounded-xl p-3 text-xs ${remainingToSpend >= 0 ? "bg-primary/10 text-primary" : "bg-destructive/15 text-destructive"}`}>
            {remainingToSpend >= 0
              ? `Dentro da linha: ainda restam ${formatUsd(remainingToSpend)} (~${formatUsd(dailyAllowance)}/dia) mantendo sua sobra de ${formatUsd(reserveTarget)} intacta.`
              : `Você passou ${formatUsd(Math.abs(remainingToSpend))} da linha deste mês — o FinFlow avisa antes de mexer na sua sobra.`}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-background/80 p-5">
          <div className="mb-3 flex items-center justify-between">
            <p className="sales-eyebrow text-xs uppercase text-muted-foreground">Gastos registrados ({expenses.length})</p>
            <span className="text-xs text-muted-foreground">Total: {formatUsd(totalSpent)}</span>
          </div>
          <ul className="max-h-48 space-y-2 overflow-y-auto pr-1">
            {expenses.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">{item.name}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {item.category === "essentials" ? "Essenciais" : "Desejos"} · {item.source === "bank" ? "Do banco" : item.source === "voice" ? "Por áudio" : "Fixo do mês"}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="font-medium">-{formatUsd(item.amount, item.amount % 1 !== 0)}</span>
                  <button
                    type="button"
                    aria-label={`Remover ${item.name}`}
                    onClick={() => onRemoveExpense(item.id)}
                    className="rounded p-1 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}