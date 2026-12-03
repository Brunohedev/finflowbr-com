import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SalesDetails } from "@/components/sales/SalesDetails";
import { Eyebrow } from "@/components/sales/SalesSection";
import { trackVisit } from "@/lib/salesTracking";
import hero from "@/assets/finflow-sales-hero.png.asset.json";
import "./sales.css";

export default function Sales() {
  const { search } = useLocation();
  const plansPath = `/planos${search}`;

  useEffect(() => { trackVisit("/vendas", search); }, [search]);

  useEffect(() => {
    const previous = document.title;
    document.title = "FinFlow — Seu dinheiro finalmente sobrando";
    return () => { document.title = previous; };
  }, []);

  return (
    <div className="sales-page dark bg-background font-body text-foreground">
      <header className="sticky top-0 z-20 border-b border-border bg-background/80 backdrop-blur">
        <nav aria-label="Navegação da página de vendas" className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-4">
          <Link to={`/vendas${search}`} aria-label="FinFlow início" className="font-heading text-xl font-semibold">FinFlow<span className="text-primary">.</span></Link>
          <div className="hidden items-center gap-7 text-sm md:flex">{[["#beneficios", "Benefícios"], ["#demonstracao", "Como funciona"], ["#diferenca", "Diferença"], ["#duvidas", "Dúvidas"]].map(([h, l]) => <a key={h} href={h} className="text-muted-foreground transition-colors hover:text-foreground">{l}</a>)}</div>
          <Button asChild variant="ghost" size="sm"><Link to="/login">Entrar</Link></Button>
        </nav>
      </header>

      <main>
        <section className="sales-glow relative overflow-hidden px-6 pb-20 pt-20 md:pt-28">
          <div className="mx-auto max-w-5xl">
            <Eyebrow index="FinFlow" label="Finanças pessoais" />
            <h1 className="max-w-4xl font-heading text-5xl font-medium leading-[1.02] md:text-8xl">Seu dinheiro, finalmente <span className="text-primary">sobrando</span>.</h1>
            <p className="mt-8 max-w-xl text-lg leading-relaxed text-muted-foreground">Saiba quanto sobra no seu mês, organize seus gastos e dê espaço aos planos que realmente importam.</p>
            <dl className="mt-12 grid max-w-2xl grid-cols-3 gap-6 border-t border-border pt-6">
              {[["Teste", "3 dias grátis"], ["Método", "50-30-20"], ["Foco", "O que sobra"]].map(([k, v]) => <div key={k}><dt className="sales-eyebrow text-xs uppercase text-muted-foreground">{k}</dt><dd className="mt-1 font-heading text-lg md:text-2xl">{v}</dd></div>)}
            </dl>
            <div className="mt-12 flex flex-wrap items-center gap-6">
              <Button asChild size="lg" className="h-14 rounded-full px-8 text-base"><Link to={plansPath}>Começar 3 dias grátis <ArrowRight /></Link></Button>
              <Link to={plansPath} className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">Prefiro assinar agora</Link>
            </div>
          </div>
          <img src={new URL(hero.url, "https://finflowbr-com.lovable.app").href} alt="Imagem ilustrativa do FinFlow em um celular" className="mx-auto mt-16 w-full max-w-5xl rounded-2xl border border-border opacity-90" fetchPriority="high" />
        </section>
        <SalesDetails plansPath={plansPath} />
      </main>

      <footer className="border-t border-border px-6 py-8">
        <div className="mx-auto flex max-w-5xl flex-col justify-between gap-5 text-xs text-muted-foreground sm:flex-row sm:items-center"><p><span className="mr-3 font-heading text-lg font-semibold text-foreground">FinFlow.</span>Seu dinheiro finalmente sobrando.</p><div className="flex gap-6"><Link to="/privacy" className="hover:text-foreground">Privacidade</Link><Link to={plansPath} className="hover:text-foreground">Planos</Link><Link to="/login" className="hover:text-foreground">Entrar</Link></div></div>
      </footer>
    </div>
  );
}
