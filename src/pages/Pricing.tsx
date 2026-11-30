import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Check, Loader2, Crown, Trash2 } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  DEFAULT_BILLING_CAPABILITIES,
  fetchBillingCapabilities,
  type ClientBillingCapabilities,
} from "@/lib/billingCapabilities";
import { useBillingCheckout } from "@/hooks/useBillingCheckout";
import { RegionNotice } from "@/components/billing/RegionNotice";
import { ConsentDialog } from "@/components/billing/ConsentDialog";
import { PLAN_PRICES, checkoutMessage, currencyForDisplay } from "@/lib/billingDisplay";

interface Plan {
  id: string;
  name: string;
  period: string;
  description: string;
  features: string[];
  popular?: boolean;
}

const PLANS: Plan[] = [
  {
    id: "mensal",
    name: "Mensal",
    period: "/mês",
    description: "Ideal para começar",
    features: [
      "Controle completo de gastos",
      "Categorias personalizáveis",
      "Reserva de emergência",
      "Metas financeiras",
      "Relatórios mensais",
    ],
  },
  {
    id: "semestral",
    name: "Semestral",
    period: "/6 meses",
    description: "Economia de ~5%",
    popular: true,
    features: [
      "Features do plano Mensal + Semestral integradas",
      "Economia em relação ao mensal",
      "Suporte prioritário",
      "Insights avançados",
      "Projeções financeiras",
    ],
  },
  {
    id: "anual",
    name: "Anual",
    period: "/ano",
    description: "Melhor custo-benefício",
    features: [
      "Todas as funcionalidades integradas",
      "Maior economia",
      "Acesso antecipado a novidades",
      "Relatórios anuais completos",
      "Simulador de crescimento",
    ],
  },
];

const Pricing = () => {
  const { isAuthenticated, isLoading, subscription, checkSubscription, logout, user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState<string | null>(null);
  const [capabilities, setCapabilities] = useState<ClientBillingCapabilities>(DEFAULT_BILLING_CAPABILITIES);
  const [capabilitiesLoading, setCapabilitiesLoading] = useState(true);
  const { t } = useLanguage();
  const billing = useBillingCheckout(isAuthenticated ? user?.id : undefined);

  useEffect(() => {
    let active = true;
    fetchBillingCapabilities()
      .then((result) => {
        if (active) setCapabilities(result);
      })
      .finally(() => {
        if (active) setCapabilitiesLoading(false);
      });
    return () => { active = false; };
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  const displayCurrency = currencyForDisplay(billing.region);
  const prices = PLAN_PRICES[displayCurrency];
  const trialAvailable = subscription?.trialAvailable !== false;
  const showRegion = capabilities.checkoutV2 && !subscription?.subscribed && !subscription?.needsPaymentUpdate;
  const controlsLocked = capabilitiesLoading || (capabilities.checkoutV2 && billing.regionLoading);

  const handleUseUsd = async () => {
    try {
      const result = await billing.useUsd();
      if (result?.code) toast.info(t(checkoutMessage(result.code)));
    } catch (err) {
      console.error("[Pricing] Region error:", err);
      toast.error(t("Não foi possível definir o preço. Tente novamente."));
    }
  };

  const handleSubscribe = async (planId: string, skipTrial = false) => {
    if (controlsLocked) return;
    if (capabilities.checkoutV2) {
      if (!isAuthenticated) {
        navigate("/login?mode=register&next=/planos");
        return;
      }
      if (!billing.region) {
        toast.info(t(checkoutMessage("region_required")));
        return;
      }
      const code = await billing.requestQuote(planId, skipTrial);
      if (code) toast.info(t(checkoutMessage(code)));
      return;
    }

    const loadingKey = `${planId}:${skipTrial ? "direct" : "trial"}`;
    setLoading(loadingKey);
    try {
      const { data, error } = await supabase.functions.invoke("create-checkout", {
        body: { plan: planId },
      });

      if (error) throw error;
      if (data?.url) {
        window.location.href = data.url;
        return;
      }
      toast.error(t("Não foi possível iniciar o checkout. Tente novamente."));
    } catch (err: any) {
      console.error("[Pricing] Checkout error:", err);
      toast.error(t("Não foi possível iniciar o checkout. Tente novamente."));
    } finally {
      setLoading(null);
    }
  };

  const handleConfirm = async () => {
    const code = await billing.confirmQuote();
    if (!code) return;
    if (code === "already_subscribed" || code === "checkout_already_completed") {
      await checkSubscription();
      toast.success(t("Sua assinatura já está ativa."));
      navigate("/app", { replace: true });
      return;
    }
    toast.info(t(checkoutMessage(code)));
  };

  const handleManageSubscription = async () => {
    setLoading("portal");
    try {
      const { data, error } = await supabase.functions.invoke("customer-portal");
      if (error) throw error;
      if (data?.url) {
        window.open(data.url, "_blank");
      }
    } catch (err: any) {
      console.error("Portal error:", err);
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="ios-safe-page min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-foreground mb-2">Escolha seu plano</h1>
          <p className="text-muted-foreground">
            {capabilities.checkoutV2
              ? t("Comece com 3 dias grátis no plano escolhido!")
              : "Tenha controle total das suas finanças pessoais"}
          </p>
        </div>

        {showRegion && billing.region && (
          <RegionNotice
            region={billing.region}
            canSwitch={isAuthenticated}
            busy={billing.savingRegion}
            onUseUsd={handleUseUsd}
          />
        )}

        {subscription?.needsPaymentUpdate && (
          <div className="mb-8 p-4 rounded-xl border border-destructive/40 bg-destructive/5 text-center">
            <p className="text-sm text-foreground">
              {t("Não conseguimos cobrar seu cartão. Atualize a forma de pagamento para voltar a usar o FinFlow.")}
            </p>
            <Button size="sm" className="mt-2" onClick={handleManageSubscription} disabled={loading === "portal"}>
              {loading === "portal" ? <Loader2 className="animate-spin mr-2 h-4 w-4" /> : null}
              {t("Atualizar cartão")}
            </Button>
          </div>
        )}

        {subscription?.subscribed && (
          <div className="mb-8 p-4 rounded-xl border border-primary/30 bg-primary/5 text-center">
            <p className="text-sm text-foreground">
              {subscription.status === "trialing" ? "Você está no teste grátis do plano " : "Você tem o plano "}
              <strong className="capitalize">{subscription.plan}</strong>
              {subscription.status === "trialing" ? "" : " ativo"}
              {subscription.subscriptionEnd && (
                <> até <strong>{new Date(subscription.subscriptionEnd).toLocaleDateString("pt-BR")}</strong></>
              )}
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-2"
              onClick={handleManageSubscription}
              disabled={loading === "portal"}
            >
              {loading === "portal" ? <Loader2 className="animate-spin mr-2 h-4 w-4" /> : null}
              Gerenciar assinatura
            </Button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PLANS.map((plan) => {
            const isCurrentPlan = subscription?.subscribed && subscription.plan === plan.id;
            return (
              <div
                key={plan.id}
                className={cn(
                  "relative rounded-2xl border p-6 flex flex-col transition-all",
                  plan.popular
                    ? "border-primary shadow-lg shadow-primary/10 scale-[1.02]"
                    : "border-border",
                  isCurrentPlan && "ring-2 ring-primary"
                )}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground text-xs font-semibold px-3 py-1 rounded-full flex items-center gap-1">
                    <Crown className="h-3 w-3" /> Popular
                  </div>
                )}
                {isCurrentPlan && (
                  <div className="absolute -top-3 right-4 bg-accent text-accent-foreground text-xs font-semibold px-3 py-1 rounded-full">
                    Seu plano
                  </div>
                )}

                <div className="mb-4">
                  <h3 className="text-lg font-semibold text-foreground">{plan.name}</h3>
                  <p className="text-xs text-muted-foreground">{plan.description}</p>
                </div>

                <div className="mb-6">
                  <span className="text-3xl font-bold text-foreground">{prices[plan.id]}</span>
                  <span className="text-muted-foreground text-sm">{plan.period}</span>
                  {capabilities.checkoutV2 && !subscription?.subscribed && trialAvailable && (
                    <p className="text-xs font-medium text-primary mt-1">
                      {displayCurrency === "brl"
                        ? t("3 dias grátis (72h) • R$ 0 hoje para novos assinantes")
                        : t("3 dias grátis (72h) • $0 hoje para novos assinantes")}
                    </p>
                  )}
                </div>

                <ul className="space-y-2 mb-6 flex-1">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2 text-sm text-foreground">
                      <Check className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                      {feature}
                    </li>
                  ))}
                </ul>

                {isCurrentPlan ? (
                  <Button
                    className="w-full"
                    variant={plan.popular ? "default" : "outline"}
                    disabled
                  >
                    Plano atual
                  </Button>
                ) : capabilities.checkoutV2 && !controlsLocked ? (
                  <div className="space-y-2">
                    {trialAvailable && (
                      <Button
                        className="w-full"
                        variant={plan.popular ? "default" : "outline"}
                        onClick={() => handleSubscribe(plan.id, false)}
                        disabled={billing.busyKey !== null || billing.confirming}
                      >
                        {billing.busyKey === `${plan.id}:trial` ? <Loader2 className="animate-spin mr-2 h-4 w-4" /> : null}
                        {billing.busyKey === `${plan.id}:trial`
                          ? t("Carregando...")
                          : isAuthenticated
                          ? t("Começar 3 dias grátis")
                          : t("Criar conta e testar grátis")}
                      </Button>
                    )}
                    <Button
                      className="w-full"
                      variant={trialAvailable ? (plan.popular ? "outline" : "secondary") : (plan.popular ? "default" : "outline")}
                      onClick={() => handleSubscribe(plan.id, true)}
                      disabled={billing.busyKey !== null || billing.confirming}
                    >
                      {billing.busyKey === `${plan.id}:direct` ? <Loader2 className="animate-spin mr-2 h-4 w-4" /> : null}
                      {billing.busyKey === `${plan.id}:direct` ? t("Carregando...") : t("Assinar agora")}
                    </Button>
                  </div>
                ) : (
                  <Button
                    className="w-full"
                    variant={plan.popular ? "default" : "outline"}
                    onClick={() => handleSubscribe(plan.id, false)}
                    disabled={controlsLocked || loading !== null}
                  >
                    {controlsLocked || loading === `${plan.id}:trial` ? <Loader2 className="animate-spin mr-2 h-4 w-4" /> : null}
                    {loading === `${plan.id}:trial`
                      ? "Redirecionando..."
                      : controlsLocked
                      ? t("Carregando...")
                      : "Assinar"}
                  </Button>
                )}
              </div>
            );
          })}
        </div>

        {capabilities.checkoutV2 && (
          <p className="text-center text-xs text-muted-foreground mt-4">
            {t("")}
          </p>
        )}

        <div className="text-center mt-8">
          {isAuthenticated && <Button variant="ghost" onClick={() => navigate("/excluir-conta")}><Trash2 className="mr-2 h-4 w-4" />{t("Excluir conta")}</Button>}
          <Button variant="ghost" onClick={async () => { if (isAuthenticated) await logout(); navigate("/", { replace: true }); }}>
            Voltar à tela de cadastro
          </Button>
        </div>
      </div>
      <ConsentDialog
        quote={billing.quote}
        confirming={billing.confirming}
        onConfirm={handleConfirm}
        onClose={billing.closeQuote}
      />
    </div>
  );
};

export default Pricing;
