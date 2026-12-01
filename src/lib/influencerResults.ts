import type { CampaignBreakdownRow } from "../../supabase/functions/_shared/salesAnalytics";
import type { SavedInfluencerLink } from "./influencerLinks";

export const ALL_INFLUENCERS = "all-influencers";

export function getInfluencerOptions(rows: CampaignBreakdownRow[], links: SavedInfluencerLink[]) {
  const names = new Map(links.map((link) => [link.slug, link.name]));
  const codes = new Set([...names.keys(), ...rows.flatMap((row) => row.influencer ? [row.influencer] : [])]);
  return [...codes].map((code) => ({
    code,
    name: names.get(code) ?? code,
    label: names.has(code) ? `${names.get(code)} · ${code.slice(0, 8)}` : code,
  })).sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}

export function filterInfluencerResults(rows: CampaignBreakdownRow[], code: string): CampaignBreakdownRow[] {
  return code === ALL_INFLUENCERS ? rows : rows.filter((row) => row.influencer === code);
}