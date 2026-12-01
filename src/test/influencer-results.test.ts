import { describe, expect, it } from "vitest";
import { ALL_INFLUENCERS, filterInfluencerResults, getInfluencerOptions } from "@/lib/influencerResults";
import type { CampaignBreakdownRow } from "../../supabase/functions/_shared/salesAnalytics";
import type { SavedInfluencerLink } from "@/lib/influencerLinks";

const firstCode = "a123456789abcdef0123456789abcdef";
const secondCode = "b123456789abcdef0123456789abcdef";
const rows: CampaignBreakdownRow[] = [
  { campaign: "dezembro", influencer: firstCode, channel: "instagram", uniqueVisitors: 25, ctaClicks: 12, checkoutsStarted: 8, confirmedPurchases: 2, conversionRate: 8, revenueUsdCents: 2990, revenueBrlCents: 2990 },
  { campaign: "janeiro", influencer: firstCode, channel: "instagram", uniqueVisitors: 10, ctaClicks: 4, checkoutsStarted: 3, confirmedPurchases: 1, conversionRate: 10, revenueUsdCents: 0, revenueBrlCents: 2990 },
  { campaign: "dezembro", influencer: secondCode, channel: "tiktok", uniqueVisitors: 7, ctaClicks: 3, checkoutsStarted: 1, confirmedPurchases: 0, conversionRate: 0, revenueUsdCents: 0, revenueBrlCents: 0 },
];

function savedLink(slug: string, name: string): SavedInfluencerLink {
  return { id: slug, name, slug, source: "instagram", destination: "/", url: `https://finflowbr.com/?influencer=${slug}`, createdAt: "2026-12-01T00:00:00Z" };
}

describe("Influencer results selection", () => {
  it("isolates the selected influencer across campaigns without mixing others or changing real metrics", () => {
    const result = filterInfluencerResults(rows, firstCode);
    expect(result).toEqual([rows[0], rows[1]]);
    expect(result[0]).toMatchObject({ uniqueVisitors: 25, ctaClicks: 12, checkoutsStarted: 8, confirmedPurchases: 2, revenueUsdCents: 2990, revenueBrlCents: 2990 });
    expect(result.some((row) => row.influencer === secondCode)).toBe(false);
  });

  it("returns all real campaign rows when the selection is reset", () => {
    expect(filterInfluencerResults(rows, ALL_INFLUENCERS)).toEqual(rows);
  });

  it("keeps saved influencers with no results selectable without inventing numbers", () => {
    const absentCode = "c123456789abcdef0123456789abcdef";
    const options = getInfluencerOptions(rows, [savedLink(firstCode, "Ana"), savedLink(absentCode, "Maria")]);
    expect(options.find((option) => option.code === firstCode)?.name).toBe("Ana");
    expect(options.find((option) => option.code === absentCode)?.name).toBe("Maria");
    expect(options.find((option) => option.code === secondCode)?.name).toBe(secondCode);
    expect(options.filter((option) => option.code === firstCode)).toHaveLength(1);
    expect(filterInfluencerResults(rows, absentCode)).toEqual([]);
  });
});