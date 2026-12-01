import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import SalesBreakdownTables, { formatBrl, formatRate, formatUsd } from "./SalesBreakdownTables";
import type {
  MetricDelta,
  PeriodPreset,
  SalesAnalyticsPayload,
  SalesCountry,
  SalesCurrency,
} from "../../../supabase/functions/_shared/salesAnalytics";

const PRESETS: { id: PeriodPreset; label: string }[] = [
  { id: "today", label: "Hoje" },
  { id: "7d", label: "7 dias" },
  { id: "30d", label: "30 dias" },
  { id: "custom", label: "Personalizado" },
];

function todayYmd() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function DeltaBadge({ delta, previousText }: { delta: MetricDelta; previousText: string }) {
  const positive = delta.diff > 0;
  const negative = delta.diff < 0;
  const label = delta.pct === null ? (delta.diff > 0 ? "Novo" : "—") : `${delta.pct > 0 ? "+" : ""}${delta.pct.toFixed(1)}%`;

  return (
    <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
      <span className={positive ? "text-primary font-medium inline-flex items-center" : negative ? "text-destructive font-medium inline-flex items-center" : "font-medium"}>
        {positive && <ArrowUpRight className="w-3.5 h-3.5" />}
        {negative && <ArrowDownRight className="w-3.5 h-3.5" />}
        {label}
      </span>
      <span>vs {previousText}</span>
    </div>
  );
}

export default function SalesAnalyticsSection() {
  const [params, setParams] = useSearchParams();
  const preset = (["today", "7d", "30d", "custom"].includes(params.get("preset") ?? "")
    ? params.get("preset")
    : "30d") as PeriodPreset;
  const from = params.get("from") ?? todayYmd();
  const to = params.get("to") ?? todayYmd();
  const country = (["ALL", "BR", "US"].includes(params.get("country") ?? "")
    ? params.get("country")
    : "ALL") as "ALL" | SalesCountry;
  const currency = (["ALL", "usd", "brl"].includes(params.get("currency") ?? "")
    ? params.get("currency")
    : "ALL") as "ALL" | SalesCurrency;

  const updateParam = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => next.set(k, v));
    setParams(next, { replace: true });
  };

  const tzOffsetMinutes = useMemo(() => new Date().getTimezoneOffset(), []);
  const customValid = preset !== "custom" || (/^\d{4}-\d{2}-\d{2}$/.test(from) && /^\d{4}-\d{2}-\d{2}$/.test(to) && from <= to);

  const query = useQuery({
    queryKey: ["admin-sales-analytics", preset, preset === "custom" ? from : "", preset === "custom" ? to : "", country, currency, tzOffsetMinutes],
    enabled: customValid,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    queryFn: async (): Promise<SalesAnalyticsPayload> => {
      const { data, error } = await supabase.functions.invoke("admin-sales-analytics", {
        body: {
          preset,
          ...(preset === "custom" ? { from, to } : {}),
          country,
          currency,
          tz_offset_minutes: tzOffsetMinutes,
        },
      });
      if (error) throw error;
      return data as SalesAnalyticsPayload;
    },
  });

  const data = query.data;
  const funnelMax = data ? Math.max(1, data.current.uniqueVisitors, data.current.ctaClicks, data.current.checkoutsStarted, data.current.confirmedPurchases) : 1;

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-heading font-bold text-foreground">Analytics de Vendas</h1>
          <p className="text-sm text-muted-foreground">
            Compras confirmadas e receita exclusivamente de faturas pagas no Stripe Live.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {data && (
            <span className="text-xs text-muted-foreground">
              Atualizado às {new Date(data.updatedAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
            </span>
          )}
          <Button variant="outline" size="sm" onClick={() => query.refetch()} disabled={query.isFetching}>
            <RefreshCw className={`w-4 h-4 mr-1.5 ${query.isFetching ? "animate-spin" : ""}`} />
            Atualizar
          </Button>
        </div>
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1 rounded-xl bg-muted p-1">
          {PRESETS.map((p) => (
            <Button
              key={p.id}
              type="button"
              size="sm"
              variant={preset === p.id ? "default" : "ghost"}
              className="h-8 rounded-lg px-3 text-xs"
              onClick={() => updateParam({ preset: p.id })}
            >
              {p.label}
            </Button>
          ))}
        </div>

        {preset === "custom" && (
          <div className="flex items-center gap-2">
            <Input
              type="date"
              aria-label="Data inicial"
              value={from}
              onChange={(e) => updateParam({ from: e.target.value })}
              className="h-9 w-auto text-xs"
            />
            <span className="text-xs text-muted-foreground">até</span>
            <Input
              type="date"
              aria-label="Data final"
              value={to}
              onChange={(e) => updateParam({ to: e.target.value })}
              className="h-9 w-auto text-xs"
            />
          </div>
        )}

        <Select value={country} onValueChange={(v) => updateParam({ country: v })}>
          <SelectTrigger className="h-9 w-36 text-xs" aria-label="Filtrar por país">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Todos os países</SelectItem>
            <SelectItem value="BR">Brasil</SelectItem>
            <SelectItem value="US">EUA</SelectItem>
          </SelectContent>
        </Select>

        <Select value={currency} onValueChange={(v) => updateParam({ currency: v })}>
          <SelectTrigger className="h-9 w-36 text-xs" aria-label="Filtrar por moeda">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Todas as moedas</SelectItem>
            <SelectItem value="brl">BRL (R$)</SelectItem>
            <SelectItem value="usd">USD ($)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {!customValid && (
        <p className="text-sm text-destructive">A data inicial deve ser anterior ou igual à data final.</p>
      )}

      {query.isError && (
        <Card className="border-destructive/40">
          <CardContent className="pt-6 text-sm text-destructive">
            Não foi possível carregar os dados de vendas. Verifique sua permissão de administrador e tente atualizar.
          </CardContent>
        </Card>
      )}

      {query.isLoading && (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-28 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      )}

      {data && (
        <>
          {/* KPIs principais com comparação entre períodos */}
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
            <Card>
              <CardContent className="pt-5">
                <p className="text-xs text-muted-foreground">Visitantes únicos</p>
                <p className="text-2xl font-heading font-bold mt-1">{data.current.uniqueVisitors}</p>
                <DeltaBadge delta={data.deltas.uniqueVisitors} previousText={String(data.previous.uniqueVisitors)} />
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5">
                <p className="text-xs text-muted-foreground">Cliques em assinatura</p>
                <p className="text-2xl font-heading font-bold mt-1">{data.current.ctaClicks}</p>
                <DeltaBadge delta={data.deltas.ctaClicks} previousText={String(data.previous.ctaClicks)} />
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5">
                <p className="text-xs text-muted-foreground">Checkouts iniciados</p>
                <p className="text-2xl font-heading font-bold mt-1">{data.current.checkoutsStarted}</p>
                <DeltaBadge delta={data.deltas.checkoutsStarted} previousText={String(data.previous.checkoutsStarted)} />
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5">
                <p className="text-xs text-muted-foreground">Compras confirmadas (Stripe)</p>
                <p className="text-2xl font-heading font-bold mt-1">{data.current.confirmedPurchases}</p>
                <DeltaBadge delta={data.deltas.confirmedPurchases} previousText={String(data.previous.confirmedPurchases)} />
                <p className="text-xs text-muted-foreground mt-1">Trials iniciados: {data.current.trialsStarted}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5">
                <p className="text-xs text-muted-foreground">Receita recebida (USD)</p>
                <p className="text-2xl font-heading font-bold mt-1">{formatUsd(data.current.revenueUsdCents)}</p>
                <DeltaBadge delta={data.deltas.revenueUsdCents} previousText={formatUsd(data.previous.revenueUsdCents)} />
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5">
                <p className="text-xs text-muted-foreground">Receita recebida (BRL)</p>
                <p className="text-2xl font-heading font-bold mt-1">{formatBrl(data.current.revenueBrlCents)}</p>
                <DeltaBadge delta={data.deltas.revenueBrlCents} previousText={formatBrl(data.previous.revenueBrlCents)} />
              </CardContent>
            </Card>
          </div>

          {/* Funil e taxas de conversão entre etapas */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-base font-heading">Funil de conversão</CardTitle>
                <span className="text-xs text-muted-foreground">
                  Conversão geral (Visitante → Compra): <strong className="text-foreground">{formatRate(data.current.conversionRates.visitToPurchase)}</strong>
                </span>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                { label: "Visitantes únicos", count: data.current.uniqueVisitors, rate: null },
                { label: "Cliques nos botões de assinatura", count: data.current.ctaClicks, rate: data.current.conversionRates.visitToClick },
                { label: "Checkouts iniciados", count: data.current.checkoutsStarted, rate: data.current.conversionRates.clickToCheckout },
                { label: "Compras confirmadas", count: data.current.confirmedPurchases, rate: data.current.conversionRates.checkoutToPurchase },
              ].map((step) => (
                <div key={step.label} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-foreground">{step.label}</span>
                    <span className="text-muted-foreground">
                      <strong className="text-foreground">{step.count}</strong>
                      {step.rate !== null ? ` (${formatRate(step.rate)} da etapa anterior)` : ""}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${Math.min(100, Math.round((step.count / funnelMax) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <SalesBreakdownTables data={data} />
        </>
      )}
    </section>
  );
}