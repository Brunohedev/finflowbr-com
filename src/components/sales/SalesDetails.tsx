import { ArrowRight, Bell, Check, Landmark, Mic, PiggyBank, Target, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { SalesDemo } from "./SalesDemo";
import { SalesBankVideo } from "./SalesBankVideo";

const benefits = [
  { icon: Target, title: "A sobra vem primeiro", text: "Escolha quanto quer guardar. O orçamento do mês se organiza ao redor dessa escolha.", detail: "Sua meta → seus limites", tone: "primary" },
  { icon: Landmark, title: "Pagou? A compra chega.", text: "Com o banco conectado, as compras chegam ao FinFlow para você escolher a categoria.", detail: "Pagamento → categoria", tone: "primary" },
  { icon: Mic, title: "Fale e registre", text: "Grave um áudio contando o que gastou. Menos digitação, mais praticidade no dia a dia.", detail: "“Gastei 25 no mercado”", tone: "accent" },
  { icon: TrendingUp, title: "Veja seu futuro financeiro", text: "Explore quanto suas contribuições mensais podem acumular em 1, 5, 10 e 20 anos.", detail: "Hoje → daqui a 20 anos", tone: "accent" },
  { icon: Bell, title: "Saiba quanto ainda pode gastar", text: "Acompanhe os limites de cada categoria e tome decisões sem perder sua meta de vista.", detail: "Essenciais · Desejos · Reserva", tone: "primary" },
  { icon: PiggyBank, title: "Dê um destino ao que sobra", text: "Acompanhe a reserva de emergência e o progresso dos seus objetivos em um só lugar.", detail: "Reserva e metas", tone: "accent" },
];
const steps = [
  ["Escolha sua sobra", "Informe sua renda e quanto quer guardar. O FinFlow ajuda a distribuir o restante entre essenciais e desejos."],
  ["Viva e registre", "Receba compras do banco ou registre por áudio. Acompanhe o que ainda cabe no orçamento."],
  ["Veja seu dinheiro crescer", "Siga os limites para preservar a sobra planejada e acompanhe suas metas ao longo do tempo."],
];
const questions = [
  ["Como o FinFlow me ajuda a fazer o dinheiro sobrar?", "Você define a meta de sobra e distribui o restante do orçamento. O FinFlow mostra quanto ainda pode gastar em cada categoria. A sobra planejada depende de seguir esses limites e registrar sua renda e seus gastos corretamente."],
  ["Preciso conectar minha conta bancária?", "Não. A conexão bancária é opcional. Você também pode registrar despesas manualmente ou por áudio."],
  ["Como funciona o registro por áudio?", "Você grava um áudio dizendo o que gastou e o FinFlow transforma a informação em uma despesa. Você pode conferir o registro e sua categoria."],
  ["A progressão é uma garantia de rendimento?", "Não. É uma projeção com base no aporte mensal e na taxa escolhida. Os resultados reais dependem das contribuições, dos rendimentos e de outros fatores."],
  ["Como funciona o teste de 3 dias?", "Novos assinantes elegíveis podem escolher um plano e iniciar o teste grátis. Antes de confirmar, você vê o valor, a data da próxima cobrança e as condições. Após o teste, o plano escolhido é cobrado se a assinatura não for cancelada."],
  ["Posso assinar diretamente?", "Sim. Na página de planos, escolha Assinar agora para contratar diretamente, ou Começar 3 dias grátis para testar, quando disponível para sua conta."],
];

function Heading({ label, title, text }: { label: string; title: string; text?: string }) {
  return <div className="mx-auto mb-12 max-w-2xl text-center"><p className="sales-kicker">{label}</p><h2 className="mt-5 font-heading text-3xl font-bold leading-tight md:text-5xl">{title}</h2>{text && <p className="mx-auto mt-5 max-w-xl leading-relaxed text-muted-foreground">{text}</p>}</div>;
}

export function SalesDetails({ plansPath }: { plansPath: string }) {
  return (
    <>
      <section id="beneficios" className="sales-section">
        <div className="sales-container">
          <Heading label="BENEFÍCIOS PRINCIPAIS" title="O que o FinFlow faz por você?" text="Seu dinheiro organizado, sua sobra no centro. Simples de entender e fácil de acompanhar." />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {benefits.map(({ icon: Icon, title, text, detail, tone }) => <article key={title} className="overflow-hidden rounded-lg border border-border bg-card">
              <div className={`sales-benefit-visual ${tone === "accent" ? "bg-accent/10" : "bg-primary/10"}`}><Icon className={`h-10 w-10 ${tone === "accent" ? "text-accent" : "text-primary"}`} strokeWidth={1.5} /><p className="mt-5 text-sm font-medium text-foreground">{detail}</p></div>
              <div className="p-6"><h3 className="font-heading text-xl font-bold">{title}</h3><p className="mt-3 text-sm leading-relaxed text-muted-foreground">{text}</p></div>
            </article>)}
          </div>
        </div>
      </section>
      <section id="como-funciona" className="sales-section bg-secondary">
        <div className="sales-container">
          <Heading label="FEITO PARA A VIDA REAL" title="Como funciona?" text="Você escolhe o destino do seu dinheiro. O FinFlow ajuda a manter o caminho claro." />
          <ol className="mb-12 grid gap-8 md:grid-cols-3">{steps.map(([title, text], i) => <li key={title} className="text-center"><span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary font-heading text-xl font-bold text-primary-foreground">{i + 1}</span><h3 className="mt-5 font-heading text-xl font-bold">{title}</h3><p className="mt-3 text-sm leading-relaxed text-muted-foreground">{text}</p></li>)}</ol>
          <SalesDemo plansPath={plansPath} />
        </div>
      </section>
      <section id="app" className="sales-section">
        <div className="sales-container">
          <Heading label="CONHEÇA O APP DO FINFLOW" title="Seu dinheiro, em um só lugar." text="Do pagamento por aproximação à categoria do mês. Uma visão clara do que entrou, do que saiu e do que ainda sobra." />
          <div className="mx-auto max-w-4xl"><SalesBankVideo /></div>
          <ul className="mx-auto mt-9 flex max-w-3xl flex-wrap justify-center gap-x-7 gap-y-4 text-sm">{["Visão do mês", "Categorias", "Gastos fixos", "Parcelamentos", "Reserva", "Metas"].map(t => <li key={t} className="flex items-center gap-2"><Check className="h-4 w-4 text-primary" />{t}</li>)}</ul>
        </div>
      </section>
      <section id="planos" className="sales-section bg-secondary">
        <div className="sales-container">
          <Heading label="COMECE COM SEUS NÚMEROS REAIS" title="Chegou a hora de organizar suas finanças." text="Escolha o plano que combina com você. Comece com 3 dias grátis ou assine diretamente." />
          <div className="grid gap-5 md:grid-cols-3">{[["Mensal", "Um mês de cada vez"], ["Semestral", "Consistência para seus próximos meses"], ["Anual", "Um ano com seus objetivos em foco"]].map(([name, text]) => <article key={name} className="rounded-lg border border-border bg-card p-7"><p className="sales-kicker">FINFLOW</p><h3 className="mt-4 font-heading text-3xl font-bold">{name}</h3><p className="mt-3 min-h-12 text-sm text-muted-foreground">{text}</p><ul className="my-7 space-y-3 text-sm">{["Orçamento e categorias", "Banco e registro por áudio", "Reserva e metas", "Progressão financeira"].map(t => <li key={t} className="flex items-center gap-2"><Check className="h-4 w-4 shrink-0 text-primary" />{t}</li>)}</ul><Button asChild className="sales-cta w-full"><Link to={plansPath}>Começar 3 dias grátis <ArrowRight /></Link></Button><Button asChild variant="link" className="mt-2 w-full"><Link to={plansPath}>Assinar agora</Link></Button></article>)}</div>
          <p className="mt-7 text-center text-xs text-muted-foreground">Confira os valores e as condições na página de planos. Teste disponível para novos assinantes elegíveis.</p>
        </div>
      </section>
      <section id="duvidas" className="sales-section">
        <div className="sales-container">
          <Heading label="FAQ" title="Perguntas frequentes" />
          <Accordion type="single" collapsible className="mx-auto max-w-3xl">{questions.map(([q, a]) => <AccordionItem value={q} key={q} className="border-border"><AccordionTrigger className="gap-4 py-5 text-left text-base">{q}</AccordionTrigger><AccordionContent className="leading-relaxed text-muted-foreground">{a}</AccordionContent></AccordionItem>)}</Accordion>
        </div>
      </section>
      <section className="sales-closing sales-section text-center">
        <div className="sales-container"><p className="sales-kicker">SEU PRÓXIMO PASSO</p><h2 className="mx-auto mt-6 max-w-3xl font-heading text-3xl font-bold leading-tight md:text-5xl">Não espere o fim do mês para descobrir o que sobrou.</h2><p className="mx-auto mt-6 max-w-lg text-muted-foreground">Escolha sua meta hoje. Dê clareza ao seu presente e um caminho ao seu futuro.</p><Button asChild size="lg" className="sales-cta mt-8"><Link to={plansPath}>Quero começar com o FinFlow <ArrowRight /></Link></Button></div>
      </section>
    </>
  );
}
