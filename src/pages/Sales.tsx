import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SalesDemo } from "@/components/sales/SalesDemo";
import { SalesDetails } from "@/components/sales/SalesDetails";
import { Eyebrow } from "@/components/sales/SalesSection";
import { trackVisit } from "@/lib/salesTracking";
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
          <div className="hidden items-center gap-7 text-sm md:flex">{[["#demonstracao", "Testar agora"], ["#beneficios", "Benefícios"], ["#diferenca", "Diferença"], ["#duvidas", "Dúvidas"]].map(([h, l]) => <a key={h} href={h} className="text-muted-foreground transition-colors hover:text-foreground">{l}</a>)}</div>
          <Button asChild variant="ghost" size="sm"><Link to="/login">Entrar</Link></Button>
        </nav>
      </header>

      <main>
        <section className="sales-glow relative overflow-hidden px-6 pb-16 pt-12 md:pb-24 md:pt-20">
          <div className="mx-auto max-w-5xl">
            <Eyebrow index="FinFlow" label="Teste na prática agora" />
            <h1 className="max-w-4xl font-heading text-4xl font-medium leading-[1.03] sm:text-5xl md:text-7xl">
              Escolha quanto quer que <span className="text-primary">sobre</span>. O FinFlow garante.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Defina sua sobra logo no início, mantenha seus gastos na linha sem abrir mão do que gosta — com compras direto do banco ou por áudio — e veja quanto terá com os anos.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-5">
              <Button asChild size="lg" className="h-12 rounded-full px-7 text-sm sm:h-14 sm:px-8 sm:text-base"><Link to={plansPath}>Começar 3 dias grátis <ArrowRight /></Link></Button>
              <Link to={plansPath} className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">Prefiro assinar agora</Link>
            </div>
            <div className="mt-10 md:mt-14">
              <SalesDemo plansPath={plansPath} />
            </div>
          </div>
        </section>
        <SalesDetails plansPath={plansPath} />
      </main>

      <footer className="border-t border-border px-6 py-8">
        <div className="mx-auto flex max-w-5xl flex-col justify-between gap-5 text-xs text-muted-foreground sm:flex-row sm:items-center"><p><span className="mr-3 font-heading text-lg font-semibold text-foreground">FinFlow.</span>Seu dinheiro finalmente sobrando.</p><div className="flex gap-6"><Link to="/privacy" className="hover:text-foreground">Privacidade</Link><Link to={plansPath} className="hover:text-foreground">Planos</Link><Link to="/login" className="hover:text-foreground">Entrar</Link></div></div>
      </footer>
    </div>
  );
}
