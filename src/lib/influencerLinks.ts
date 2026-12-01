export const PUBLIC_APP_ORIGIN = "https://finflowbr.com";
const STORAGE_KEY = "finflow_admin_influencer_links";

export type InfluencerSource = "instagram" | "tiktok" | "youtube" | "whatsapp" | "outro";
export type InfluencerDestination = "/" | "/vsl" | "/planos";

export const INFLUENCER_SOURCES: { value: InfluencerSource; label: string; utmSource: string }[] = [
  { value: "instagram", label: "Instagram", utmSource: "instagram" },
  { value: "tiktok", label: "TikTok", utmSource: "tiktok" },
  { value: "youtube", label: "YouTube", utmSource: "youtube" },
  { value: "whatsapp", label: "WhatsApp", utmSource: "whatsapp" },
  { value: "outro", label: "Outro", utmSource: "influencer" },
];

export const INFLUENCER_DESTINATIONS: { value: InfluencerDestination; label: string }[] = [
  { value: "/", label: "Página inicial (/)" },
  { value: "/vsl", label: "Vídeo de apresentação (/vsl)" },
  { value: "/planos", label: "Planos e preços (/planos)" },
];

export interface SavedInfluencerLink {
  id: string;
  name: string;
  slug: string;
  source: InfluencerSource;
  destination: InfluencerDestination;
  campaign?: string;
  url: string;
  createdAt: string;
}

const VALID_SOURCES = new Set<string>(INFLUENCER_SOURCES.map((s) => s.value));
const VALID_DESTINATIONS = new Set<string>(INFLUENCER_DESTINATIONS.map((d) => d.value));

export function slugifyTrackingTag(raw: string): string {
  return raw
    .trim()
    .replace(/^@+/, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export type BuildInfluencerLinkResult =
  | { ok: true; url: string; influencerSlug: string; campaignSlug?: string; utmSource: string }
  | { ok: false; error: string };

export function createInfluencerCode(): string {
  return crypto.randomUUID().replace(/-/g, "");
}

export function buildInfluencerLink(input: {
  name: string;
  source: InfluencerSource;
  destination: InfluencerDestination;
  campaign?: string;
  origin?: string;
  trackingCode?: string;
}): BuildInfluencerLinkResult {
  if (!slugifyTrackingTag(input.name)) {
    return { ok: false, error: "Informe o nome ou @ do influenciador." };
  }

  const sourceEntry = INFLUENCER_SOURCES.find((s) => s.value === input.source);
  if (!sourceEntry) {
    return { ok: false, error: "Origem inválida." };
  }

  if (!VALID_DESTINATIONS.has(input.destination)) {
    return { ok: false, error: "Página de destino inválida." };
  }

  const influencerSlug = input.trackingCode ?? createInfluencerCode();
  if (!/^[a-f0-9]{32}$/.test(influencerSlug)) {
    return { ok: false, error: "Código de rastreamento inválido." };
  }

  const campaignSlug = input.campaign ? slugifyTrackingTag(input.campaign) : "";
  const baseUrl = new URL(input.destination, input.origin ?? PUBLIC_APP_ORIGIN);
  baseUrl.searchParams.set("utm_source", sourceEntry.utmSource);
  if (campaignSlug) {
    baseUrl.searchParams.set("utm_campaign", campaignSlug);
  }
  baseUrl.searchParams.set("influencer", influencerSlug);

  return {
    ok: true,
    url: baseUrl.toString(),
    influencerSlug,
    ...(campaignSlug ? { campaignSlug } : {}),
    utmSource: sourceEntry.utmSource,
  };
}

export function loadSavedInfluencerLinks(): SavedInfluencerLink[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is SavedInfluencerLink => {
      if (!item || typeof item !== "object") return false;
      const rec = item as Record<string, unknown>;
      return (
        typeof rec["id"] === "string" &&
        typeof rec["name"] === "string" &&
        typeof rec["slug"] === "string" &&
        typeof rec["url"] === "string" &&
        typeof rec["createdAt"] === "string" &&
        typeof rec["source"] === "string" &&
        VALID_SOURCES.has(rec["source"]) &&
        typeof rec["destination"] === "string" &&
        VALID_DESTINATIONS.has(rec["destination"])
      );
    });
  } catch {
    return [];
  }
}

export function saveInfluencerLinks(links: SavedInfluencerLink[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(links));
  } catch {
    // ignore storage quota errors
  }
}