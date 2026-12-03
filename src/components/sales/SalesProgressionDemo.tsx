import { useState } from "react";
import { TrendingUp } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import {
  PROGRESSION_HORIZONS, RATE_PRESETS, calculateProgression, formatUsd,
} from "@/lib/salesDemo";

interface SalesProgressionDemoProps {
  monthlySavings: number;
  rateIndex: number;
  onRateIndexChange: (index: number) => void;
  onMonthlySavingsOverride: (amount: number) => void;
}

export function SalesProgressionDemo({
  monthlySavings, rateIndex, onRateIndexChange, onMonthlySavingsOverride,
}: SalesProgressionDemoProps) {
  const [selectedYears, setSelectedYears] = useState<number>(20);

  const preset = RATE_PRESETS[rateIndex] ?? RATE_PRESETS[1];
  const points = PROGRESSION_HORIZONS.map((years) => calculateProgression(monthlySavings, preset.rate, years));
  const maxTotal = Math.max(1, points[points.length - 1]?.total ?? 1);
  const activePoint = points.find((p) => p.years === selectedYears) ?? points[points.length - 1];

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="space-y-5">
        <div>
          <p className="sales-eyebrow flex items-center gap-2 text-xs uppercase text-primary"><TrendingUp className="h-3.5 w-3.5" />Passo 3 · Progressão com os anos</p>
          <h3 className="mt-2 font-heading text-2xl font-medium">Saiba quanto você vai ter daqui a 1, 5, 10 e 20 anos.</h3>
          <p className="mt-1.5 text-sm text-muted-foreground">
            A progressão usa automaticamente o valor que você escolheu sobrar por mês. Arraste para testar outros aportes e toque nas barras para ver os detalhes.
          </p>
        </div>

        <div className="rounded-xl border border-primary/40 bg-primary/10 p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-primary">Guardando por mês</span>
            <span className="font-heading text-xl font-semibold text-primary">{formatUsd(monthlySavings)}</span>
          </div>
          <Slider
            aria-label="Valor guardado por mês na progressão"
            value={[Math.min(5000, Math.max(50, Math.round(monthlySavings)))]}
            min={50}
            max={5000}
            step={50}
            onValueChange={(v) => onMonthlySavingsOverride(v[0] ?? 500)}
          />
        </div>

        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">Perfil de rendimento estimado (ilustrativo)</p>
          <div className="grid grid-cols-3 gap-2">
            {RATE_PRESETS.map((item, idx) => (
              <button
                key={item.label}
                type="button"
                onClick={() => onRateIndexChange(idx)}
                className={`rounded-xl border px-3 py-2 text-left text-xs transition-colors ${rateIndex === idx ? "border-primary bg-primary/15 text-primary" : "border-border bg-background text-muted-foreground hover:text-foreground"}`}
              >
                <span className="block font-medium">{item.label}</span>
                <span className="text-[11px] opacity-80">{Math.round(item.rate * 100)}% ao ano</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-col justify-between rounded-2xl border border-border bg-background/80 p-5 space-y-6">
        <div className="flex h-48 items-end gap-3 pt-4">
          {points.map((point) => {
            const isSelected = point.years === activePoint?.years;
            const barHeight = Math.max(18, Math.round((point.total / maxTotal) * 124));
            return (
              <button
                key={point.years}
                type="button"
                onClick={() => setSelectedYears(point.years)}
                className="group flex flex-1 flex-col items-center gap-2 text-center focus:outline-none"
              >
                <span className={`text-[11px] font-semibold ${isSelected ? "text-primary" : "text-muted-foreground group-hover:text-foreground"}`}>
                  {formatUsd(point.total)}
                </span>
                <span
                  className={`w-full rounded-t-lg transition-all duration-300 ${isSelected ? "bg-primary shadow-lg shadow-primary/25" : "bg-primary/35 group-hover:bg-primary/60"}`}
                  style={{ height: `${barHeight}px` }}
                />
                <span className={`text-xs ${isSelected ? "font-semibold text-foreground" : "text-muted-foreground"}`}>{point.label}</span>
              </button>
            );
          })}
        </div>

        {activePoint && (
          <div className="grid grid-cols-3 gap-2 rounded-xl border border-border bg-card p-3.5 text-xs">
            <div>
              <p className="text-muted-foreground">Em {activePoint.label}</p>
              <p className="mt-1 font-heading text-base font-semibold text-primary">{formatUsd(activePoint.total)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Seu esforço</p>
              <p className="mt-1 font-heading text-base font-semibold">{formatUsd(activePoint.contributed)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Juros compostos</p>
              <p className="mt-1 font-heading text-base font-semibold text-accent">+{formatUsd(activePoint.earnings)}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}