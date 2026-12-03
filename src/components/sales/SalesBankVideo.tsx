import { useState } from "react";
import { Landmark } from "lucide-react";
import { Button } from "@/components/ui/button";

import posterAsset from "@/assets/videos/finflow-tap-payment-poster.jpg.asset.json";
import videoAsset from "@/assets/videos/finflow-tap-category.mp4.asset.json";

export function SalesBankVideo() {
  const src = new URL(videoAsset.url, "https://finflowbr-com.lovable.app").href;
  const poster = posterAsset.url;
  const [failed, setFailed] = useState(false);

  return (
    <div className="space-y-3">
      <p className="sales-eyebrow flex items-center gap-2 text-xs uppercase text-primary">
        <Landmark className="h-3.5 w-3.5" /> Do pagamento ao FinFlow
      </p>
      <div className="aspect-video overflow-hidden rounded-lg border border-border bg-background">
        {failed ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-4 text-center">
            <p className="text-sm text-muted-foreground">Não foi possível carregar o vídeo.</p>
            <Button variant="outline" size="sm" onClick={() => setFailed(false)}>Tentar novamente</Button>
          </div>
        ) : (
          <video
            className="h-full w-full object-contain"
            src={src}
            poster={poster}
            controls
            playsInline
            preload="metadata"
            aria-label="Pagamento por aproximação, compra no FinFlow e desconto na categoria escolhida"
            onError={() => setFailed(true)}
          />
        )}
      </div>
      <p className="text-xs text-muted-foreground">Pagamento por aproximação → compra recebida → categoria atualizada.</p>
    </div>
  );
}