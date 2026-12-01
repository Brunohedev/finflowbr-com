import { useMemo, useState } from "react";
import { Check, Copy, Link2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  buildInfluencerLink,
  createInfluencerCode,
  INFLUENCER_DESTINATIONS,
  INFLUENCER_SOURCES,
  loadSavedInfluencerLinks,
  saveInfluencerLinks,
  type InfluencerDestination,
  type InfluencerSource,
  type SavedInfluencerLink,
} from "@/lib/influencerLinks";

const SOURCE_LABELS = Object.fromEntries(INFLUENCER_SOURCES.map((s) => [s.value, s.label])) as Record<InfluencerSource, string>;

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to textarea fallback
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

export default function InfluencerLinkGenerator() {
  const [name, setName] = useState("");
  const [trackingCode, setTrackingCode] = useState(createInfluencerCode);
  const [source, setSource] = useState<InfluencerSource>("instagram");
  const [destination, setDestination] = useState<InfluencerDestination>("/");
  const [campaign, setCampaign] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [links, setLinks] = useState<SavedInfluencerLink[]>(() => loadSavedInfluencerLinks());

  const preview = useMemo(
    () => (name.trim() ? buildInfluencerLink({ name, source, destination, campaign, trackingCode }) : null),
    [name, source, destination, campaign, trackingCode],
  );

  const markCopied = (key: string) => {
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 2000);
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const built = buildInfluencerLink({ name, source, destination, campaign, trackingCode });
    if ("error" in built) {
      setError(built.error);
      return;
    }
    setError(null);

    const entry: SavedInfluencerLink = {
      id: crypto.randomUUID(),
      name: name.trim(),
      slug: built.influencerSlug,
      source,
      destination,
      ...(built.campaignSlug ? { campaign: built.campaignSlug } : {}),
      url: built.url,
      createdAt: new Date().toISOString(),
    };

    const next = [entry, ...links.filter((item) => item.url !== built.url)];
    setLinks(next);
    saveInfluencerLinks(next);

    if (await copyToClipboard(built.url)) {
      markCopied("preview");
    }
  };

  const handleCopy = async (url: string, key: string) => {
    if (await copyToClipboard(url)) {
      markCopied(key);
    }
  };

  const handleRemove = (id: string) => {
    const next = links.filter((item) => item.id !== id);
    setLinks(next);
    saveInfluencerLinks(next);
  };

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-bold text-foreground">Links de Influenciadores</h1>
        <p className="text-sm text-muted-foreground">
          Crie um link único por influenciador para acompanhar visitas, checkouts e vendas separados em Analytics de Vendas.
        </p>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-heading">Gerar novo link</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleGenerate} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="influencer-name">Nome ou @ do influenciador</Label>
                <Input
                  id="influencer-name"
                  placeholder="ex: @anasilva ou Ana Silva"
                  value={name}
                  maxLength={80}
                  onChange={(e) => { setName(e.target.value); setTrackingCode(createInfluencerCode()); if (error) setError(null); }}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="influencer-source">Origem</Label>
                <Select value={source} onValueChange={(v) => setSource(v as InfluencerSource)}>
                  <SelectTrigger id="influencer-source" aria-label="Origem">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {INFLUENCER_SOURCES.map((item) => (
                      <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="influencer-destination">Página de destino</Label>
                <Select value={destination} onValueChange={(v) => setDestination(v as InfluencerDestination)}>
                  <SelectTrigger id="influencer-destination" aria-label="Página de destino">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {INFLUENCER_DESTINATIONS.map((item) => (
                      <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="influencer-campaign">Campanha (opcional)</Label>
                <Input
                  id="influencer-campaign"
                  placeholder="ex: lancamento-dezembro"
                  value={campaign}
                  maxLength={80}
                  onChange={(e) => setCampaign(e.target.value)}
                />
              </div>
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            {preview?.ok && (
              <div className="rounded-xl border border-border bg-muted/50 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>Link pronto para enviar</span>
                  <span className="break-all">Código: <strong className="text-foreground">{preview.influencerSlug}</strong></span>
                </div>
                <p className="text-xs font-mono break-all text-foreground">{preview.url}</p>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <Button type="submit">
                {copiedKey === "preview" ? <Check className="w-4 h-4 mr-1.5" /> : <Link2 className="w-4 h-4 mr-1.5" />}
                {copiedKey === "preview" ? "Link gerado e copiado!" : "Gerar e copiar link"}
              </Button>
              {preview?.ok && (
                <Button type="button" variant="outline" onClick={() => handleCopy(preview.url, "preview")}>
                  <Copy className="w-4 h-4 mr-1.5" />
                  Copiar prévia
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-heading">Links salvos neste navegador ({links.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {links.length === 0 ? (
            <p className="text-sm text-muted-foreground py-2">
              Nenhum link gerado ainda. Preencha o nome do influenciador acima para criar o primeiro.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {links.map((item) => (
                <li key={item.id} className="py-3 first:pt-0 last:pb-0 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
                      <span className="font-medium text-foreground">{item.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {SOURCE_LABELS[item.source]} · {item.destination}{item.campaign ? ` · ${item.campaign}` : ""}
                      </span>
                    </div>
                    <p className="text-xs font-mono break-all text-muted-foreground">{item.url}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button type="button" variant="outline" size="sm" onClick={() => handleCopy(item.url, item.id)}>
                      {copiedKey === item.id ? <Check className="w-3.5 h-3.5 mr-1" /> : <Copy className="w-3.5 h-3.5 mr-1" />}
                      {copiedKey === item.id ? "Copiado" : "Copiar"}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Remover link de ${item.name}`}
                      onClick={() => handleRemove(item.id)}
                    >
                      <Trash2 className="w-4 h-4 text-muted-foreground" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </section>
  );
}