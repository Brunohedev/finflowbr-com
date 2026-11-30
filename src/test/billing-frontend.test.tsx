import { beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import Pricing from "@/pages/Pricing";
import Sucesso from "@/pages/Sucesso";
import type { ReactNode } from "react";

const mocks = vi.hoisted(() => ({
  invoke: vi.fn(),
  checkSubscription: vi.fn(),
  logout: vi.fn(),
  isAuthenticated: false,
  user: { id: "user-1", email: "user@example.com" } as { id: string; email: string } | null,
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { functions: { invoke: mocks.invoke } },
}));
vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({
    isAuthenticated: mocks.isAuthenticated,
    isLoading: false,
    subscription: null,
    checkSubscription: mocks.checkSubscription,
    logout: mocks.logout,
    user: mocks.isAuthenticated ? mocks.user : null,
  }),
}));
vi.mock("@/i18n/LanguageContext", () => ({ useLanguage: () => ({ t: (s: string) => s, language: "pt" }) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));

const renderWithQuery = (ui: ReactNode) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
};

const LocationEcho = () => {
  const loc = useLocation();
  return <output aria-label="route">{`${loc.pathname}${loc.search}`}</output>;
};

describe("gated billing frontend flows", () => {
  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();
    mocks.isAuthenticated = false;
    mocks.checkSubscription.mockResolvedValue(undefined);
  });

  it("routes unauthenticated visitors to sign up with return to /planos when checkout_v2 is active", async () => {
    mocks.invoke.mockImplementation(async (name: string) => {
      if (name === "billing-capabilities") {
        return { data: { checkout_v2: true, checkout_confirmation: true, account_deletion_with_cancellation: true, trial_seconds: 259200 }, error: null };
      }
      if (name === "billing-region") {
        return { data: { region: { country: "BR", currency: "brl", locked: false } }, error: null };
      }
      return { data: null, error: null };
    });
    renderWithQuery(
      <MemoryRouter initialEntries={["/planos"]}>
        <Routes>
          <Route path="/planos" element={<Pricing />} />
          <Route path="/login" element={<LocationEcho />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(await screen.findByText("R$ 29,90")).toBeInTheDocument();
    expect(screen.getByText("R$ 187,86")).toBeInTheDocument();
    const buttons = await screen.findAllByRole("button", { name: "Criar conta e testar grátis" });
    fireEvent.click(buttons[0]);
    const route = await screen.findByLabelText("route");
    expect(route.textContent).toBe("/login?mode=register&next=/planos");
  });

  it("requests quote, requires explicit consent, and calls create-checkout-v2 when authenticated", async () => {
    mocks.isAuthenticated = true;
    mocks.invoke.mockImplementation(async (name: string) => {
      if (name === "billing-capabilities") {
        return { data: { checkout_v2: true, checkout_confirmation: true, account_deletion_with_cancellation: true, trial_seconds: 259200 }, error: null };
      }
      if (name === "billing-region") {
        return { data: { region: { country: "BR", currency: "brl", locked: false } }, error: null };
      }
      if (name === "billing-quote") {
        return {
          data: {
            quote: {
              plan: "mensal", country: "BR", currency: "brl", trial_seconds: 259200,
              price_display: "R$ 29,90", period_display: "por mês",
              terms_version: "2026-11-30.1", terms_locale: "pt",
              terms_text: "Plano Mensal: R$ 29,90 por mês. 3 dias gratuitos.",
            },
          },
          error: null,
        };
      }
      return { data: { url: null, code: "already_subscribed", trial: false }, error: null };
    });
    renderWithQuery(
      <MemoryRouter initialEntries={["/planos"]}>
        <Routes>
          <Route path="/planos" element={<Pricing />} />
          <Route path="/app" element={<LocationEcho />} />
        </Routes>
      </MemoryRouter>,
    );
    const buttons = await screen.findAllByRole("button", { name: "Começar 3 dias grátis" });
    fireEvent.click(buttons[0]);

    expect(await screen.findByTestId("consent-terms")).toHaveTextContent("R$ 29,90 por mês");
    const continueBtn = screen.getByRole("button", { name: "Continuar para o cartão" });
    expect(continueBtn).toBeDisabled();
    fireEvent.click(screen.getByRole("checkbox", { name: "Li e aceito as condições acima" }));
    expect(continueBtn).not.toBeDisabled();
    fireEvent.click(continueBtn);

    await waitFor(() =>
      expect(mocks.invoke).toHaveBeenCalledWith("create-checkout-v2", {
        body: expect.objectContaining({
          plan: "mensal",
          terms_version: "2026-11-30.1",
          locale: "pt",
          trial_seconds: 259200,
          request_id: expect.any(String),
        }),
      })
    );
    expect((await screen.findByLabelText("route")).textContent).toBe("/app");
  });

  it("allows direct subscription without trial via skip_trial and immediate-charge consent", async () => {
    mocks.isAuthenticated = true;
    mocks.invoke.mockImplementation(async (name: string) => {
      if (name === "billing-capabilities") {
        return { data: { checkout_v2: true, checkout_confirmation: true, account_deletion_with_cancellation: true, trial_seconds: 259200 }, error: null };
      }
      if (name === "billing-region") {
        return { data: { region: { country: "US", currency: "usd", locked: false } }, error: null };
      }
      if (name === "billing-quote") {
        return {
          data: {
            quote: {
              plan: "mensal", country: "US", currency: "usd", trial_seconds: 0,
              price_display: "US$ 29.90", period_display: "por mês",
              terms_version: "2026-11-30.1", terms_locale: "pt",
              terms_text: "Plano Mensal: US$ 29.90 por mês. Não há período gratuito.",
            },
          },
          error: null,
        };
      }
      return { data: { url: null, code: "already_subscribed", trial: false }, error: null };
    });
    renderWithQuery(
      <MemoryRouter initialEntries={["/planos"]}>
        <Routes>
          <Route path="/planos" element={<Pricing />} />
          <Route path="/app" element={<LocationEcho />} />
        </Routes>
      </MemoryRouter>,
    );
    const directButtons = await screen.findAllByRole("button", { name: "Assinar agora" });
    fireEvent.click(directButtons[0]);
    expect(await screen.findByTestId("consent-terms")).toHaveTextContent("Não há período gratuito.");
    expect(mocks.invoke).toHaveBeenCalledWith("billing-quote", {
      body: { plan: "mensal", locale: "pt", skip_trial: true },
    });
    fireEvent.click(screen.getByRole("checkbox", { name: "Li e aceito as condições acima" }));
    fireEvent.click(screen.getByRole("button", { name: "Continuar para o cartão" }));
    await waitFor(() =>
      expect(mocks.invoke).toHaveBeenCalledWith("create-checkout-v2", {
        body: expect.objectContaining({
          plan: "mensal",
          skip_trial: true,
          trial_seconds: 0,
          terms_version: "2026-11-30.1",
          request_id: expect.any(String),
        }),
      })
    );
  });

  it("lets Brazilian users switch to USD when using a foreign card", async () => {
    mocks.isAuthenticated = true;
    mocks.invoke.mockImplementation(async (name: string, options?: { body?: { action?: string } }) => {
      if (name === "billing-capabilities") {
        return { data: { checkout_v2: true, checkout_confirmation: true, account_deletion_with_cancellation: true, trial_seconds: 259200 }, error: null };
      }
      if (name === "billing-region") {
        return options?.body?.action === "use_usd"
          ? { data: { region: { country: "US", currency: "usd", locked: false } }, error: null }
          : { data: { region: { country: "BR", currency: "brl", locked: false } }, error: null };
      }
      return { data: null, error: null };
    });
    renderWithQuery(
      <MemoryRouter initialEntries={["/planos"]}>
        <Routes>
          <Route path="/planos" element={<Pricing />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(await screen.findByText("R$ 29,90")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Meu cartão é de outro país: pagar em dólares" }));
    expect(await screen.findByText("$29.90")).toBeInTheDocument();
  });

  it("confirms 72h trial start on /sucesso via checkout-confirmation", async () => {
    mocks.isAuthenticated = true;
    mocks.invoke.mockImplementation(async (name: string) => {
      if (name === "billing-capabilities") {
        return { data: { checkout_v2: true, checkout_confirmation: true, account_deletion_with_cancellation: true, trial_seconds: 259200 }, error: null };
      }
      return { data: { subscribed: true, trial_started: true, payment_received: false }, error: null };
    });
    render(
      <MemoryRouter initialEntries={["/sucesso?session_id=cs_live_abc123"]}>
        <Routes>
          <Route path="/sucesso" element={<Sucesso />} />
          <Route path="/app" element={<LocationEcho />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(await screen.findByRole("heading", { name: /Teste grátis ativado/i })).toBeInTheDocument();
    expect(mocks.invoke).toHaveBeenCalledWith("checkout-confirmation", {
      body: { session_id: "cs_live_abc123" },
    });
  });

  it("shows expired state on /sucesso when checkout-confirmation reports CHECKOUT_EXPIRED", async () => {
    mocks.isAuthenticated = true;
    mocks.invoke.mockImplementation(async (name: string) => {
      if (name === "billing-capabilities") {
        return { data: { checkout_v2: true, checkout_confirmation: true, account_deletion_with_cancellation: true, trial_seconds: 259200 }, error: null };
      }
      return { data: { code: "CHECKOUT_EXPIRED" }, error: null };
    });
    render(
      <MemoryRouter initialEntries={["/sucesso?session_id=cs_live_expired1"]}>
        <Routes>
          <Route path="/sucesso" element={<Sucesso />} />
          <Route path="/planos" element={<LocationEcho />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(await screen.findByRole("heading", { name: "Checkout expirado" })).toBeInTheDocument();
  });

  it("shows card country mismatch on /sucesso when BRL checkout used a foreign card", async () => {
    mocks.isAuthenticated = true;
    mocks.invoke.mockImplementation(async (name: string) => {
      if (name === "billing-capabilities") {
        return { data: { checkout_v2: true, checkout_confirmation: true, account_deletion_with_cancellation: true, trial_seconds: 259200 }, error: null };
      }
      return { data: { subscribed: false, activation: "card_country_mismatch" }, error: null };
    });
    renderWithQuery(
      <MemoryRouter initialEntries={["/sucesso?session_id=cs_live_mismatch1"]}>
        <Routes>
          <Route path="/sucesso" element={<Sucesso />} />
          <Route path="/planos" element={<LocationEcho />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole("heading", { name: "O preço em reais exige cartão emitido no Brasil. Nenhuma assinatura foi criada." }),
    ).toBeInTheDocument();
  });

  it("keeps plan buttons disabled while billing-capabilities is loading so legacy checkout cannot fire", async () => {
    mocks.isAuthenticated = true;
    let resolveCapabilities!: (value: { data: Record<string, unknown>; error: null }) => void;
    mocks.invoke.mockImplementation((name: string) => {
      if (name === "billing-capabilities") {
        return new Promise((resolve) => { resolveCapabilities = resolve; });
      }
      if (name === "billing-region") {
        return Promise.resolve({ data: { region: { country: "US", currency: "usd", locked: false } }, error: null });
      }
      return Promise.resolve({ data: null, error: null });
    });
    renderWithQuery(
      <MemoryRouter initialEntries={["/planos"]}>
        <Routes>
          <Route path="/planos" element={<Pricing />} />
        </Routes>
      </MemoryRouter>,
    );
    const loadingButtons = screen.getAllByRole("button", { name: "Carregando..." });
    expect(loadingButtons[0]).toBeDisabled();
    fireEvent.click(loadingButtons[0]);
    expect(mocks.invoke).not.toHaveBeenCalledWith("create-checkout", expect.anything());
    resolveCapabilities({
      data: { checkout_v2: true, checkout_confirmation: true, account_deletion_with_cancellation: true, trial_seconds: 259200 },
      error: null,
    });
    const readyButtons = await screen.findAllByRole("button", { name: "Começar 3 dias grátis" });
    expect(readyButtons[0]).not.toBeDisabled();
  });
});