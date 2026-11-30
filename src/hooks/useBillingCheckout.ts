import { useCallback, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/i18n/LanguageContext";
import type { BillingQuote, BillingRegion } from "@/lib/billingDisplay";

/**
 * Price region, terms quote, consent and setup-mode checkout for the plans page.
 * The backend decides country, currency, price and trial eligibility; this hook only
 * carries the user's choice (trial vs direct) and explicit consent.
 */
export function useBillingCheckout(userId: string | undefined) {
  const { language } = useLanguage();
  const locale = language === "en" ? "en" : language === "es" ? "es" : "pt";
  const queryClient = useQueryClient();
  const key = ["billing-region", userId];
  const [quote, setQuote] = useState<BillingQuote | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  const regionQuery = useQuery({
    queryKey: key,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    queryFn: async (): Promise<BillingRegion | null> => {
      const { data, error } = await supabase.functions.invoke("billing-region", { body: { action: "detect" } });
      if (error) throw error;
      return data?.region ?? null;
    },
  });

  type RegionAnswer = { region: BillingRegion | null; code?: string };
  const usdMutation = useMutation({
    mutationFn: async (): Promise<RegionAnswer> => {
      const { data, error } = await supabase.functions.invoke("billing-region", { body: { action: "use_usd" } });
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => queryClient.setQueryData(key, data.region ?? null),
  });

  const requestQuote = useCallback(async (plan: string, skipTrial = false): Promise<string | null> => {
    setBusyKey(`${plan}:${skipTrial ? "direct" : "trial"}`);
    try {
      const { data, error } = await supabase.functions.invoke("billing-quote", {
        body: { plan, locale, ...(skipTrial ? { skip_trial: true } : {}) },
      });
      if (error) throw error;
      if (!data?.quote) return data?.code ?? "error";
      setQuote({ ...(data.quote as BillingQuote), skip_trial: skipTrial });
      return null;
    } catch (err) {
      console.error("[Billing] quote error:", err);
      return "error";
    } finally {
      setBusyKey(null);
    }
  }, [locale]);

  const confirmQuote = useCallback(async (): Promise<string | null> => {
    if (!quote) return "error";
    setConfirming(true);
    try {
      const { data, error } = await supabase.functions.invoke("create-checkout-v2", {
        body: {
          plan: quote.plan,
          terms_version: quote.terms_version,
          locale: quote.terms_locale,
          trial_seconds: quote.trial_seconds,
          request_id: crypto.randomUUID(),
          ...(quote.skip_trial ? { skip_trial: true } : {}),
        },
      });
      if (error) throw error;
      if (data?.url) {
        window.location.href = data.url;
        return null;
      }
      const code: string = data?.code ?? "error";
      if (code === "terms_changed" || code === "terms_outdated") {
        const again = await requestQuote(quote.plan, quote.skip_trial === true);
        if (again) setQuote(null);
      } else {
        setQuote(null);
      }
      if (code === "location_required") await usdMutation.mutateAsync().catch(() => undefined);
      return code;
    } catch (err) {
      console.error("[Billing] checkout error:", err);
      setQuote(null);
      return "error";
    } finally {
      setConfirming(false);
    }
  }, [quote, requestQuote, usdMutation]);

  return {
    region: regionQuery.data ?? null,
    regionLoading: regionQuery.isLoading,
    useUsd: usdMutation.mutateAsync,
    savingRegion: usdMutation.isPending,
    quote,
    closeQuote: () => setQuote(null),
    busyKey,
    confirming,
    requestQuote,
    confirmQuote,
  };
}