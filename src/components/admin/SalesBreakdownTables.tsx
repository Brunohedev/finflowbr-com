import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { SalesAnalyticsPayload, SalesChannel } from "../../../supabase/functions/_shared/salesAnalytics";
import { loadSavedInfluencerLinks } from "@/lib/influencerLinks";
import { ALL_INFLUENCERS, filterInfluencerResults, getInfluencerOptions } from "@/lib/influencerResults";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const CHANNEL_LABELS: Record<SalesChannel, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  direct: "Direto",
  other: "Outros",
};

export const formatUsd = (cents: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);

export const formatBrl = (cents: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(cents / 100);

export const formatRate = (rate: number | null) => (rate === null ? "—" : `${rate.toFixed(1)}%`);

export default function SalesBreakdownTables({ data }: { data: SalesAnalyticsPayload }) {
  const [selectedInfluencer, setSelectedInfluencer] = useState(ALL_INFLUENCERS);
  const links = loadSavedInfluencerLinks();
  const influencerNames = new Map(links.map((link) => [link.slug, link.name]));
  const influencerOptions = getInfluencerOptions(data.byCampaign, links);
  const influencerRows = filterInfluencerResults(data.byCampaign, selectedInfluencer);
  const chartData = data.byChannel.map((row) => ({
    name: CHANNEL_LABELS[row.channel],
    Visitantes: row.uniqueVisitors,
    Cliques: row.ctaClicks,
    Checkouts: row.checkoutsStarted,
    Compras: row.confirmedPurchases,
  }));

  return (
    <div className="space-y-6">
      {/* Origem dos visitantes */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-heading">Origem dos visitantes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} className="fill-muted-foreground" />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} className="fill-muted-foreground" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    borderColor: "hsl(var(--border))",
                    borderRadius: "0.75rem",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="Visitantes" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Checkouts" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Compras" fill="hsl(var(--secondary-foreground))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Origem</TableHead>
                  <TableHead className="text-right">Visitantes</TableHead>
                  <TableHead className="text-right">Cliques</TableHead>
                  <TableHead className="text-right">Checkouts</TableHead>
                  <TableHead className="text-right">Compras</TableHead>
                  <TableHead className="text-right">Conversão</TableHead>
                  <TableHead className="text-right">Receita USD</TableHead>
                  <TableHead className="text-right">Receita BRL</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.byChannel.map((row) => (
                  <TableRow key={row.channel}>
                    <TableCell className="font-medium">{CHANNEL_LABELS[row.channel]}</TableCell>
                    <TableCell className="text-right">{row.uniqueVisitors}</TableCell>
                    <TableCell className="text-right">{row.ctaClicks}</TableCell>
                    <TableCell className="text-right">{row.checkoutsStarted}</TableCell>
                    <TableCell className="text-right font-medium">{row.confirmedPurchases}</TableCell>
                    <TableCell className="text-right">{formatRate(row.conversionRate)}</TableCell>
                    <TableCell className="text-right">{formatUsd(row.revenueUsdCents)}</TableCell>
                    <TableCell className="text-right">{formatBrl(row.revenueBrlCents)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* País e Moeda */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-heading">Por país (Brasil e EUA)</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>País</TableHead>
                  <TableHead className="text-right">Visitantes</TableHead>
                  <TableHead className="text-right">Checkouts</TableHead>
                  <TableHead className="text-right">Trials</TableHead>
                  <TableHead className="text-right">Compras</TableHead>
                  <TableHead className="text-right">Receita</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.byCountry.map((row) => (
                  <TableRow key={row.country}>
                    <TableCell className="font-medium">{row.country === "BR" ? "Brasil" : "EUA"}</TableCell>
                    <TableCell className="text-right">{row.uniqueVisitors}</TableCell>
                    <TableCell className="text-right">{row.checkoutsStarted}</TableCell>
                    <TableCell className="text-right">{row.trialsStarted}</TableCell>
                    <TableCell className="text-right font-medium">{row.confirmedPurchases}</TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      {row.country === "BR" ? formatBrl(row.revenueBrlCents) : formatUsd(row.revenueUsdCents)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-heading">Por moeda (BRL e USD)</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Moeda</TableHead>
                  <TableHead className="text-right">Checkouts</TableHead>
                  <TableHead className="text-right">Trials</TableHead>
                  <TableHead className="text-right">Compras</TableHead>
                  <TableHead className="text-right">Receita recebida</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.byCurrency.map((row) => (
                  <TableRow key={row.currency}>
                    <TableCell className="font-medium uppercase">{row.currency}</TableCell>
                    <TableCell className="text-right">{row.checkoutsStarted}</TableCell>
                    <TableCell className="text-right">{row.trialsStarted}</TableCell>
                    <TableCell className="text-right font-medium">{row.confirmedPurchases}</TableCell>
                    <TableCell className="text-right font-medium whitespace-nowrap">
                      {row.currency === "brl" ? formatBrl(row.revenueCents) : formatUsd(row.revenueCents)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Campanha e Influenciador */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-base font-heading">Resultados por influenciador e campanha</CardTitle>
            <Select value={selectedInfluencer} onValueChange={setSelectedInfluencer}>
              <SelectTrigger className="w-full sm:w-72" aria-label="Filtrar resultados por influenciador">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_INFLUENCERS}>Todos os influenciadores</SelectItem>
                {influencerOptions.map((option) => (
                  <SelectItem key={option.code} value={option.code}>{option.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {influencerRows.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4">
              {selectedInfluencer === ALL_INFLUENCERS
                ? "Nenhum resultado atribuído a campanhas ou influenciadores nos filtros selecionados."
                : "Nenhum resultado registrado para este influenciador nos filtros selecionados."}
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Campanha</TableHead>
                  <TableHead>Influenciador</TableHead>
                  <TableHead>Origem</TableHead>
                  <TableHead className="text-right">Visitantes</TableHead>
                  <TableHead className="text-right">Cliques</TableHead>
                  <TableHead className="text-right">Checkouts</TableHead>
                  <TableHead className="text-right">Compras</TableHead>
                  <TableHead className="text-right">Conversão</TableHead>
                  <TableHead className="text-right">USD</TableHead>
                  <TableHead className="text-right">BRL</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {influencerRows.map((row, idx) => (
                  <TableRow key={`${row.campaign}-${row.influencer ?? ""}-${idx}`}>
                    <TableCell className="font-medium">{row.campaign}</TableCell>
                    <TableCell>{row.influencer ? influencerNames.get(row.influencer) ?? row.influencer : "—"}</TableCell>
                    <TableCell>{CHANNEL_LABELS[row.channel]}</TableCell>
                    <TableCell className="text-right">{row.uniqueVisitors}</TableCell>
                    <TableCell className="text-right">{row.ctaClicks}</TableCell>
                    <TableCell className="text-right">{row.checkoutsStarted}</TableCell>
                    <TableCell className="text-right font-medium">{row.confirmedPurchases}</TableCell>
                    <TableCell className="text-right">{formatRate(row.conversionRate)}</TableCell>
                    <TableCell className="text-right">{formatUsd(row.revenueUsdCents)}</TableCell>
                    <TableCell className="text-right">{formatBrl(row.revenueBrlCents)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}