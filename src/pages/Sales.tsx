import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowDown, ArrowRight, Check, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SalesDetails } from "@/components/sales/SalesDetails";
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
    <div className="sales-page bg-background text-foreground">
      <header className="border-b border-border bg-card">
        <nav aria-label="Navegação da página de vendas" className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-5">
          <Link to={`/vendas${search}`} aria-label="FinFlow início" className="flex items-center gap-2 font-heading text-2xl font-semibold"><Wallet className="h-7 w-7 text-primary" strokeWidth={1.8} />FinFlow<span className="text-primary">.</span></Link>
          <div className="hidden items-center gap-7 text-sm text-muted-foreground md:flex"><Button asChild variant="link" className="h-auto p-0 text-muted-foreground"><a href="#beneficios">Benefícios</a></Button><Button asChild variant="link" className="h-auto p-0 text-muted-foreground"><a href="#como-funciona">Como funciona</a></Button><Button asChild variant="link" className="h-auto p-0 text-muted-foreground"><a href="#duvidas">Dúvidas</a></Button></div>
          <Button asChild variant="ghost" className="shrink-0"><Link to="/login">Entrar <ArrowRight /></Link></Button>
        </nav>
      </header>

      <main>
        <section className="sales-hero relative isolate overflow-hidden bg-card">
          <img src={new URL(hero.url, "https://finflowbr-com.lovable.app").href} alt="Imagem ilustrativa do FinFlow em um celular, com visão do dinheiro restante e categorias de gastos" className="sales-hero-image absolute inset-0 -z-10 h-full w-full object-cover" fetchPriority="high" />
          <div className="sales-hero-content mx-auto flex max-w-6xl items-center px-6">
            <div className="sales-hero-copy max-w-lg py-14 md:py-20">
              <p className="mb-5 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary"><span className="h-1.5 w-1.5 rounded-full bg-primary" />Finanças simples. Vida mais leve.</p>
              <h1 className="font-heading text-5xl font-semibold leading-[1.08] md:text-6xl">FinFlow.<br /><span className="text-primary">Seu dinheiro</span><br />finalmente<br />sobrando.</h1>
              <p className="mt-6 max-w-sm text-base leading-relaxed text-muted-foreground">Saiba quanto sobra no seu mês, organize seus gastos e dê espaço aos planos que realmente importam.</p>
              <div className="mt-8 flex flex-col items-start gap-4">
                <Button asChild size="lg" className="h-12 px-6 text-base"><Link to={plansPath}>Começar 3 dias grátis <ArrowRight /></Link></Button>
                <Button asChild variant="link" className="h-auto p-0 text-sm text-foreground"><Link to={plansPath}>Prefiro assinar agora <ArrowRight className="h-3 w-3" /></Link></Button>
              </div>
              <p className="mt-6 flex items-center gap-2 text-xs text-muted-foreground"><Check className="h-3.5 w-3.5 text-primary" />Teste disponível para novos assinantes elegíveis.</p>
            </div>
          </div>
          <span className="absolute bottom-3 right-6 text-[10px] text-muted-foreground">Imagem ilustrativa</span>
        </section>

        <div className="border-y border-border bg-secondary px-6 py-5">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 text-sm"><p className="font-medium">O que importa não é só quanto você ganha. É quanto fica.</p><Button asChild variant="link" className="h-auto p-0 text-xs"><a href="#beneficios">Conheça o FinFlow <ArrowDown className="h-3 w-3" /></a></Button></div>
        </div>
        <SalesDetails plansPath={plansPath} />
      </main>

      <footer className="bg-card px-6 py-8">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-5 text-xs text-muted-foreground sm:flex-row sm:items-center"><p><span className="mr-3 font-heading text-lg font-semibold text-foreground">FinFlow.</span>Seu dinheiro finalmente sobrando.</p><div className="flex gap-6"><Button asChild variant="link" className="h-auto p-0 text-xs text-muted-foreground"><Link to="/privacy">Privacidade</Link></Button><Button asChild variant="link" className="h-auto p-0 text-xs text-muted-foreground"><Link to={plansPath}>Planos</Link></Button><Button asChild variant="link" className="h-auto p-0 text-xs text-muted-foreground"><Link to="/login">Entrar</Link></Button></div></div>
      </footer>
    </div>
  );
}