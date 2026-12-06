import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowDown, ArrowRight, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SalesDetails } from "@/components/sales/SalesDetails";
import { trackVisit } from "@/lib/salesTracking";
import heroAsset from "@/assets/finflow-sales-hero.png.asset.json";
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
    <div className="sales-page bg-background font-body text-foreground">
      <header className="border-b border-border bg-background">
        <nav aria-label="Navegação da página de vendas" className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <Link to={`/vendas${search}`} aria-label="FinFlow início" className="flex items-center gap-2 font-heading text-2xl font-bold text-primary"><Wallet className="h-7 w-7" />FinFlow</Link>
          <div className="hidden items-center gap-7 text-sm md:flex">{[["#beneficios", "Benefícios"], ["#como-funciona", "Como funciona"], ["#planos", "Planos"], ["#duvidas", "Dúvidas"]].map(([h, l]) => <a key={h} href={h} className="text-muted-foreground hover:text-primary">{l}</a>)}</div>
          <Button asChild variant="outline" size="sm" className="rounded-full"><Link to="/login">Entrar <ArrowRight /></Link></Button>
        </nav>
      </header>
      <main>
        <section className="sales-hero relative isolate overflow-hidden">
          <img src={heroAsset.url} alt="Celular com a visão do orçamento mensal do FinFlow" className="sales-hero-image absolute inset-0 -z-10 h-full w-full object-cover" fetchPriority="high" />
          <div className="mx-auto max-w-6xl px-5 pb-12 pt-12 sm:px-8 md:pb-20 md:pt-20">
            <p className="sales-kicker">CONHEÇA O FINFLOW</p>
            <h1 className="mt-6 max-w-xl font-heading text-4xl font-bold leading-[1.12] md:text-6xl">FinFlow. Seu dinheiro finalmente <span className="text-primary">sobrando.</span></h1>
            <p className="mt-6 max-w-md text-base leading-relaxed text-muted-foreground md:text-lg">Escolha quanto quer que sobre no mês. Organize o resto sem abrir mão do que gosta — e saiba quanto seu dinheiro pode crescer com os anos.</p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Button asChild size="lg" className="sales-cta"><Link to={plansPath}>Começar 3 dias grátis <ArrowRight /></Link></Button>
              <Button asChild variant="link" className="px-0"><a href="#demonstracao">Testar a demonstração <ArrowDown /></a></Button>
            </div>
            <ul className="mt-9 flex max-w-lg flex-wrap gap-x-5 gap-y-3 text-xs font-medium text-primary"><li>✓ Você define a sobra</li><li>✓ Banco ou áudio</li><li>✓ Progressão com os anos</li></ul>
          </div>
        </section>
        <SalesDetails plansPath={plansPath} />
      </main>
      <footer className="border-t border-border px-5 py-9 sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 text-xs text-muted-foreground sm:flex-row sm:items-center"><p><span className="mb-2 block font-heading text-xl font-bold text-primary">FinFlow</span>Seu dinheiro finalmente sobrando.</p><div className="flex flex-wrap gap-6"><Link to="/privacy">Privacidade</Link><Link to={plansPath}>Planos</Link><Link to="/login">Entrar</Link></div></div>
      </footer>
    </div>
  );
}
