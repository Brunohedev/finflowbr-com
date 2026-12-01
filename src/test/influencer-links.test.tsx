import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { buildInfluencerLink, loadSavedInfluencerLinks, slugifyTrackingTag } from "@/lib/influencerLinks";
import { captureAttributionFromUrl } from "@/lib/salesTracking";
import { classifyChannel } from "../../supabase/functions/_shared/salesAnalytics";
import InfluencerLinkGenerator from "@/components/admin/InfluencerLinkGenerator";

describe("Influencer link generator utility", () => {
  it("normalizes accents, handles, spaces and symbols into clean slugs", () => {
    expect(slugifyTrackingTag("@Ana Cláudia")).toBe("ana-claudia");
    expect(slugifyTrackingTag("  Maria_Fit 2026! ")).toBe("maria-fit-2026");
    expect(slugifyTrackingTag("   @@@  ")).toBe("");
  });

  it("rejects empty or symbol-only influencer names", () => {
    expect(buildInfluencerLink({ name: "   ", source: "instagram", destination: "/" })).toEqual({
      ok: false,
      error: "Informe o nome ou @ do influenciador.",
    });
    expect(buildInfluencerLink({ name: "@@@", source: "tiktok", destination: "/planos" }).ok).toBe(false);
  });

  it("builds tracked URLs compatible with salesTracking and salesAnalytics", () => {
    const res = buildInfluencerLink({
      name: "@Ana Cláudia",
      source: "instagram",
      destination: "/",
      campaign: "Lançamento Dezembro",
      trackingCode: "a123456789abcdef0123456789abcdef",
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.url).toBe("https://finflowbr.com/?utm_source=instagram&utm_campaign=lancamento-dezembro&influencer=a123456789abcdef0123456789abcdef");

    localStorage.clear();
    const parsed = new URL(res.url);
    const attr = captureAttributionFromUrl(parsed.search);
    expect(attr.utm_source).toBe("instagram");
    expect(attr.utm_campaign).toBe("lancamento-dezembro");
    expect(attr.influencer).toBe("a123456789abcdef0123456789abcdef");
    expect(classifyChannel({ utmSource: attr.utm_source })).toBe("instagram");
  });

  it("omits utm_campaign when blank and supports /vsl and /planos destinations", () => {
    const res = buildInfluencerLink({
      name: "Lucas",
      source: "tiktok",
      destination: "/planos",
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const parsed = new URL(res.url);
    expect(parsed.pathname).toBe("/planos");
    expect(parsed.searchParams.get("utm_source")).toBe("tiktok");
    expect(parsed.searchParams.has("utm_campaign")).toBe(false);
    expect(parsed.searchParams.get("influencer")).toMatch(/^[a-f0-9]{32}$/);
    expect(res.url).not.toContain("lucas");
  });

  it("generates independent random codes instead of embedding the influencer name", () => {
    const input = { name: "@Ana Silva", source: "instagram" as const, destination: "/" as const };
    const first = buildInfluencerLink(input);
    const second = buildInfluencerLink(input);
    expect(first.ok && second.ok).toBe(true);
    if (!first.ok || !second.ok) return;
    expect(first.influencerSlug).toMatch(/^[a-f0-9]{32}$/);
    expect(first.influencerSlug).not.toBe(second.influencerSlug);
    expect(first.url).not.toContain("ana-silva");
  });

  it("rejects a name supplied as the tracking code", () => {
    expect(buildInfluencerLink({ name: "Ana", source: "instagram", destination: "/", trackingCode: "ana" }).ok).toBe(false);
  });
});

describe("InfluencerLinkGenerator UI", () => {
  beforeEach(() => {
    localStorage.clear();
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
      configurable: true,
    });
  });

  it("shows validation error on empty submit, then generates, copies, saves and removes a link", async () => {
    const { unmount } = render(<InfluencerLinkGenerator />);

    fireEvent.click(screen.getByRole("button", { name: /Gerar e copiar link/i }));
    expect(screen.getByText("Informe o nome ou @ do influenciador.")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Nome ou @ do influenciador/i), { target: { value: "@Ana Silva" } });
    fireEvent.change(screen.getByLabelText(/Campanha/i), { target: { value: "Dezembro" } });
    fireEvent.click(screen.getByRole("button", { name: /Gerar e copiar link/i }));

    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalled();
    });
    const saved = loadSavedInfluencerLinks();
    expect(saved).toHaveLength(1);
    const expectedUrl = saved[0].url;
    expect(saved[0].name).toBe("@Ana Silva");
    expect(saved[0].slug).toMatch(/^[a-f0-9]{32}$/);
    expect(expectedUrl).not.toContain("ana-silva");
    expect(new URL(expectedUrl).searchParams.get("influencer")).toBe(saved[0].slug);
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(expectedUrl);
    expect(screen.getByText("Links salvos neste navegador (1)")).toBeInTheDocument();

    // Survives remount via localStorage
    unmount();
    render(<InfluencerLinkGenerator />);
    expect(screen.getByText("Links salvos neste navegador (1)")).toBeInTheDocument();
    expect(screen.getByText(expectedUrl)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Remover link de @Ana Silva" }));
    expect(screen.getByText("Links salvos neste navegador (0)")).toBeInTheDocument();
  });
});