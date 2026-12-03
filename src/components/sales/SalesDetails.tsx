import { ArrowRight, Check, X } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { SalesSection } from "./SalesSection";

const benefits = [
  ["Sobra definida por regra", "Você escolhe quanto quer guardar no mês e o FinFlow mantém o restante dentro da linha sem cortar o que você gosta."],
  ["Banco direto ou por áudio", "Conecte seu banco para as compras chegarem sozinhas, ou grave um áudio dizendo quanto gastou."],
  ["Progressão com os anos", "Veja quanto o que sobra hoje pode virar em 1, 5, 10 e 20 anos de forma visual e simples."],
  ["Reserva e metas reais", "Acompanhe sua reserva de emergência, parcelas, recorrências e objetivos em um só lugar."],
];

const steps = [
  ["Dia 1", "Organize sua renda", "Adicione suas fontes de renda e defina como dividir o orçamento."],
  ["Semana 1", "Traga seus gastos", "Registre despesas, parcelas e contas fixas do mês."],
  ["Mês 1", "Veja o que sobra", "Entenda para onde vai o dinheiro e dê um destino ao que fica."],
];

const questions = [
  ["Preciso entender de finanças para usar?", "Não. O FinFlow organiza receitas, despesas e metas em uma visão simples, com foco no dinheiro que ainda resta no mês."],
  ["Como funciona o teste de 3 dias?", "Novos assinantes elegíveis podem escolher um plano e iniciar o teste grátis. Antes de confirmar, você vê o valor, a data da próxima cobrança e as condições. Após o teste, o plano escolhido é cobrado se a assinatura não for cancelada."],
  ["Posso assinar sem fazer o teste?", "Sim. Na página de planos, escolha Assinar agora para contratar diretamente, ou Começar 3 dias grátis para testar, quando disponível para sua conta."],
  ["Preciso conectar minha conta bancária?", "Não. Você pode registrar suas receitas e despesas manualmente."],
];

export function SalesDetails({ plansPath }: { plansPath: string }) {
  return (
    <>
      <SalesSection id="beneficios" index="01" label="O que você recebe" title={<>Clareza sobre o seu dinheiro, <span className="text-primary">todo mês</span>.</>} intro="Nada de planilha complicada: o FinFlow mostra o que entra, o que sai e o que fica para você.">
        <div className="grid gap-px overflow-hidden rounded-2xl border border-border bg-border md:grid-cols-2">
          {benefits.map(([title, text], i) => (
            <article key={title} className="bg-background p-8">
              <p className="sales-eyebrow mb-8 flex justify-between text-xs text-muted-foreground"><span>0{i + 1}</span><span className="text-primary">Incluso</span></p>
              <h3 className="mb-3 font-heading text-2xl font-medium">{title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{text}</p>
            </article>
          ))}
        </div>
      </SalesSection>

      <SalesSection id="diferenca" index="02" label="A diferença" title={<>Feito para você ver o que <span className="text-primary">sobra</span>.</>}>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-border p-8">
            <p className="mb-6 text-sm text-muted-foreground">Planilhas e apps complexos</p>
            <ul className="space-y-4 text-muted-foreground">{["Dezenas de tabelas e gráficos", "Você não sabe quanto ainda pode gastar", "Desiste depois de poucas semanas"].map(t => <li key={t} className="flex gap-3"><X className="mt-0.5 h-5 w-5 shrink-0" />{t}</li>)}</ul>
          </div>
          <div className="rounded-2xl border border-primary/40 bg-primary/5 p-8">
            <p className="mb-6 text-sm text-primary">FinFlow</p>
            <ul className="space-y-4">{["Um número principal: o que sobra no mês", "Orçamento dividido de forma automática", "Simples o bastante para usar todo dia"].map(t => <li key={t} className="flex gap-3"><Check className="mt-0.5 h-5 w-5 shrink-0 text-primary" />{t}</li>)}</ul>
          </div>
        </div>
      </SalesSection>

      <SalesSection index="03" label="Trajetória" title={<>Seu primeiro <span className="text-primary">mês</span> organizado.</>}>
        <ol className="grid gap-10 border-l border-border pl-8 md:grid-cols-3 md:border-l-0 md:border-t md:pl-0 md:pt-10">
          {steps.map(([when, title, text]) => (
            <li key={title} className="relative">
              <span className="absolute -left-[37px] top-1 h-2.5 w-2.5 rounded-full bg-primary md:-top-[45px] md:left-0" />
              <p className="sales-eyebrow mb-3 text-xs uppercase text-primary">{when}</p>
              <h3 className="mb-2 font-heading text-2xl font-medium">{title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{text}</p>
            </li>
          ))}
        </ol>
      </SalesSection>

      <SalesSection id="duvidas" index="04" label="Dúvidas" title="Antes de começar.">
        <Accordion type="single" collapsible className="max-w-3xl">
          {questions.map(([q, a]) => <AccordionItem value={q} key={q} className="border-border"><AccordionTrigger className="gap-4 py-6 text-left text-lg">{q}</AccordionTrigger><AccordionContent className="leading-relaxed text-muted-foreground">{a}</AccordionContent></AccordionItem>)}
        </Accordion>
      </SalesSection>

      <section className="sales-glow border-t border-border px-6 py-24 text-center md:py-32">
        <h2 className="mx-auto max-w-3xl font-heading text-4xl font-medium leading-[1.05] md:text-6xl">Seu próximo mês pode começar <span className="text-primary">diferente</span>.</h2>
        <Button asChild size="lg" className="mt-10 h-14 rounded-full px-8 text-base"><Link to={plansPath}>Começar 3 dias grátis <ArrowRight /></Link></Button>
        <p className="mt-5 text-sm text-muted-foreground">Para novos assinantes elegíveis. Ou <Link to={plansPath} className="text-foreground underline underline-offset-4">assine agora</Link>.</p>
      </section>
    </>
  );
}
