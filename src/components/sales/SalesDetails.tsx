import { ArrowRight, Check, CircleDollarSign, PiggyBank, SlidersHorizontal, Wallet } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const benefits = [
  { icon: Wallet, title: "Saiba quanto ainda pode gastar", description: "Veja o dinheiro restante no mês e entenda para onde cada gasto está levando você." },
  { icon: SlidersHorizontal, title: "Um orçamento que cabe na sua vida", description: "Organize essenciais, desejos e investimentos com percentuais que você pode ajustar." },
  { icon: PiggyBank, title: "Dê um destino ao que sobra", description: "Acompanhe sua reserva de emergência e transforme seus objetivos em metas financeiras." },
];

const questions = [
  { question: "Preciso entender de finanças para usar?", answer: "Não. O FinFlow organiza receitas, despesas e metas em uma visão simples, com foco no dinheiro que ainda resta no mês." },
  { question: "O que posso acompanhar no FinFlow?", answer: "Suas fontes de renda, despesas pagas e pendentes, recorrências, parcelas, orçamento por categoria, reserva de emergência, investimentos e metas." },
  { question: "Como funciona o teste de 3 dias?", answer: "Novos assinantes elegíveis podem escolher um plano e iniciar o teste grátis. Antes de confirmar, você vê o valor, a data da próxima cobrança e as condições. Após o teste, o plano escolhido é cobrado se a assinatura não for cancelada." },
  { question: "Posso assinar sem fazer o teste?", answer: "Sim. Na página de planos, escolha Assinar agora para contratar diretamente, ou Começar 3 dias grátis para testar, quando disponível para sua conta." },
  { question: "Preciso conectar minha conta bancária?", answer: "Não. Você pode registrar suas receitas e despesas manualmente e organizar suas finanças sem conectar um banco." },
];

export function SalesDetails({ plansPath }: { plansPath: string }) {
  return (
    <>
      <section id="beneficios" className="scroll-mt-24 border-b border-border bg-card">
        <div className="mx-auto grid max-w-6xl gap-10 px-6 py-12 md:grid-cols-3 md:gap-12 md:py-16">
          {benefits.map(({ icon: Icon, title, description }) => (
            <article key={title}>
              <Icon className="mb-5 h-7 w-7 text-primary" strokeWidth={1.5} />
              <h2 className="mb-3 text-xl font-semibold leading-snug">{title}</h2>
              <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="como-funciona" className="mx-auto max-w-6xl scroll-mt-24 px-6 py-16 md:py-24">
        <div className="grid gap-12 md:grid-cols-[1fr_1.15fr] md:gap-20">
          <div>
            <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-primary">Menos complicação. Mais clareza.</p>
            <h2 className="max-w-md text-3xl font-semibold leading-tight md:text-4xl">Seu mês organizado.<br />Seus planos mais perto.</h2>
            <p className="mt-5 max-w-sm leading-relaxed text-muted-foreground">Você não precisa de mais uma planilha. Precisa saber o que entra, o que sai e o que fica para você.</p>
            <Button asChild variant="link" className="mt-6 h-auto px-0 text-base"><Link to={plansPath}>Conhecer os planos <ArrowRight /></Link></Button>
          </div>
          <ol className="divide-y divide-border">
            {[
              ["01", "Comece com a sua renda", "Adicione suas fontes de renda e defina o orçamento do mês."],
              ["02", "Traga seus gastos para um só lugar", "Registre despesas e acompanhe categorias, parcelas e pagamentos."],
              ["03", "Veja o que sobra. Decida melhor.", "Acompanhe seu dinheiro restante e avance nas metas que importam."],
            ].map(([number, title, text]) => (
              <li key={number} className="flex gap-5 py-6 first:pt-0">
                <span className="font-heading text-sm text-primary">{number}</span>
                <div><h3 className="mb-2 text-lg font-semibold">{title}</h3><p className="text-sm leading-relaxed text-muted-foreground">{text}</p></div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bg-secondary py-12 md:py-16">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex items-center gap-3"><CircleDollarSign className="h-6 w-6 text-primary" /><h2 className="text-2xl font-semibold">Tudo que você precisa. Nada para complicar.</h2></div>
          <ul className="mt-8 grid gap-5 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {["Receitas e despesas em um só lugar", "Categorias e orçamento personalizáveis", "Despesas recorrentes e parceladas", "Reserva de emergência e metas", "Acompanhamento de investimentos", "Relatório e visão mensal"].map(item => <li key={item} className="flex items-center gap-3"><Check className="h-4 w-4 shrink-0 text-primary" />{item}</li>)}
          </ul>
        </div>
      </section>

      <section id="duvidas" className="mx-auto max-w-3xl scroll-mt-24 px-6 py-16 md:py-24">
        <p className="mb-3 text-center text-xs font-semibold uppercase tracking-widest text-primary">Antes de começar</p>
        <h2 className="mb-8 text-center text-3xl font-semibold">Suas dúvidas, sem complicação.</h2>
        <Accordion type="single" collapsible>
          {questions.map(({ question, answer }, index) => <AccordionItem value={String(index)} key={question}><AccordionTrigger className="gap-4 text-left text-base">{question}</AccordionTrigger><AccordionContent className="leading-relaxed text-muted-foreground">{answer}</AccordionContent></AccordionItem>)}
        </Accordion>
      </section>

      <section className="bg-foreground px-6 py-14 text-background md:py-20">
        <div className="mx-auto max-w-3xl text-center">
          <p className="mb-4 text-sm text-background/70">Seu próximo mês pode começar diferente.</p>
          <h2 className="text-3xl font-semibold leading-tight md:text-4xl">Mais controle hoje.<br />Mais possibilidades amanhã.</h2>
          <Button asChild size="lg" className="mt-8 h-12"><Link to={plansPath}>Começar com o FinFlow <ArrowRight /></Link></Button>
          <p className="mt-4 text-xs text-background/70">Teste de 3 dias para novos assinantes elegíveis. Ou assine diretamente.</p>
        </div>
      </section>
    </>
  );
}