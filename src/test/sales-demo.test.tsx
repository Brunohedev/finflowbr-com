import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { SalesDemo } from "@/components/sales/SalesDemo";
import {
  calculateProgression, parseVoiceExpense, rebalanceFromReserve, sanitizeIncome,
} from "@/lib/salesDemo";

describe("salesDemo helpers", () => {
  it("keeps essentials, wants, and reserve summing to 100%", () => {
    const next = rebalanceFromReserve(30, 50, 30);
    expect(next.reservePct).toBe(30);
    expect(next.essentialsPct + next.wantsPct + next.reservePct).toBe(100);
  });

  it("clamps negative and invalid income values", () => {
    expect(sanitizeIncome("-500")).toBe(500);
    expect(sanitizeIncome(-100)).toBe(0);
    expect(sanitizeIncome("abc")).toBe(0);
    expect(sanitizeIncome(9999999)).toBe(500000);
  });

  it("parses spoken expense phrases and infers category", () => {
    const market = parseVoiceExpense("Gastei 25 no mercado");
    expect(market).toEqual({ ok: true, name: "Mercado", amount: 25, category: "essentials" });

    const dinner = parseVoiceExpense("Gastei 48,50 no restaurante");
    expect(dinner).toEqual({ ok: true, name: "Restaurante", amount: 48.5, category: "wants" });

    const invalid = parseVoiceExpense("fui no mercado");
    expect(invalid.ok).toBe(false);
  });

  it("calculates compound progression over 20 years", () => {
    const p20 = calculateProgression(800, 0.08, 20);
    expect(p20.contributed).toBe(192000);
    expect(p20.total).toBeGreaterThan(450000);
    expect(p20.earnings).toBe(p20.total - p20.contributed);
  });
});

describe("SalesDemo interactive mini-app", () => {
  it("does not record a fictional bank expense when the video plays", () => {
    const { container } = render(<MemoryRouter><SalesDemo plansPath="/planos" /></MemoryRouter>);
    fireEvent.click(screen.getByRole("tab", { name: /2\. Banco e áudio/i }));
    const video = container.querySelector("video");
    if (!video) throw new Error("Bank demonstration video is missing");
    fireEvent.play(video);
    fireEvent.ended(video);
    expect(screen.getAllByText("$1,645").length).toBe(1);
    expect(screen.getByText("Gastos registrados (3)")).toBeInTheDocument();
  });
  it("updates surplus when income changes, records voice expenses, and shows progression", async () => {
    render(
      <MemoryRouter>
        <SalesDemo plansPath="/planos?influencer=abc" />
      </MemoryRouter>,
    );

    const incomeInput = screen.getByLabelText(/Renda mensal/i);
    fireEvent.change(incomeInput, { target: { value: "5000" } });
    expect(screen.getAllByText("$1,000").length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: /Rodar simulação do mês/i }));
    expect(screen.getByText("$5,000")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /2\. Banco e áudio/i }));
    fireEvent.click(screen.getByRole("button", { name: /Gastei 25 no mercado/i }));
    await waitFor(() => {
      expect(screen.getByText(/salvo em Essenciais/i)).toBeInTheDocument();
    });
    expect(screen.getAllByText("$1,485 de $2,500").length).toBe(1);

    fireEvent.click(screen.getByRole("tab", { name: /3\. Com os anos/i }));
    expect(screen.getByText(/Saiba quanto você vai ter daqui a 1, 5, 10 e 20 anos/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Começar 3 dias grátis/i })).toHaveAttribute(
      "href",
      "/planos?influencer=abc",
    );
  });
});