import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/i18n/LanguageContext";
import type { BillingRegion } from "@/lib/billingDisplay";

interface Props {
  region: BillingRegion;
  canSwitch: boolean;
  busy: boolean;
  onUseUsd: () => void;
}

/** Explains which price currency applies, decided server-side from connection origin. */
export function RegionNotice({ region, canSwitch, busy, onUseUsd }: Props) {
  const { t } = useLanguage();
  const inReais = region.currency === "brl";
  return (
    <div className="mb-8 p-4 rounded-xl border border-border text-center space-y-3">
      <p className="text-sm font-medium text-foreground">
        {inReais ? t("Preço em reais (R$)") : t("Preço em dólares (US$)")}
      </p>
      <p className="text-xs text-muted-foreground">
        {inReais
          ? t("Válido para acessos feitos do Brasil, com cartão emitido no Brasil.")
          : t("O preço em reais aparece apenas para acessos feitos do Brasil.")}
      </p>
      {inReais && canSwitch && (
        <Button size="sm" variant="outline" disabled={busy} onClick={onUseUsd}>
          {busy ? <Loader2 className="animate-spin mr-2 h-4 w-4" /> : null}
          {t("Meu cartão é de outro país: pagar em dólares")}
        </Button>
      )}
    </div>
  );
}