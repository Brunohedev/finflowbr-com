import { Landmark, Mic, Target, TrendingUp } from "lucide-react";
import type { ReactNode } from "react";
import { SalesSection } from "./SalesSection";

function Screen({ children }: { children: ReactNode }) {
  return <div className="rounded-[1.75rem] border border-border bg-card p-5 shadow-2xl shadow-primary/5">{children}</div>;
}

function DemoRow({ step, icon, title, text, children, reverse }: { step: string; icon: ReactNode; title: ReactNode; text: string; children: ReactNode; reverse?: boolean }) {
  return (
    <div className="grid items-center gap-8 md:grid-cols-2 md:gap-16">
      <div className={reverse ? "md:order-2" : ""}>
        <p className="sales-eyebrow mb-4 flex items-center gap-2 text-xs uppercase text-primary">{icon}{step}</p>
        <h3 className="mb-4 font-heading text-3xl font-medium leading-tight md:text-4xl">{title}</h3>
        <p className="leading-relaxed text-muted-foreground">{text}</p>
      </div>
      <div className={reverse ? "md:order-1" : ""}>{children}</div>
    </div>
  );
}

const growth = [["1 ano", "$6,240", 18], ["5 anos", "$36,180", 45], ["10 anos", "$84,900", 72], ["20 anos", "$231,400", 100]] as const;

export function SalesDemo() {
  return (
    <SalesSection id="demonstracao" index="02" label="Como funciona" title={<>Você decide quanto <span className="text-primary">sobra</span>. O FinFlow garante.</>} intro="Veja na prática o que acontece desde o primeiro dia de uso.">
      <div className="space-y-20 md:space-y-28">
        <DemoRow step="Passo 1 · Sua meta" icon={<Target className="h-4 w-4" />} title={<>Escolha quanto quer que <span className="text-primary">sobre</span> no mês.</>} text="Logo ao começar, você define o valor que quer guardar. O FinFlow divide o restante da sua renda e mostra quanto pode gastar em cada parte — sem cortar o que você gosta. Seguindo a linha, o dinheiro sobra por regra.">
          <Screen>
            <p className="text-xs text-muted-foreground">Quero que sobre neste mês</p>
            <p className="mt-1 font-heading text-4xl font-semibold text-primary">$800</p>
            <div className="mt-5 space-y-4">
              {[["Essenciais", "$1,650 de $2,000", 82], ["Desejos", "$540 de $1,000", 54], ["Sobra garantida", "$800 reservados", 100]].map(([k, v, p]) => (
                <div key={k as string}>
                  <div className="mb-1.5 flex justify-between text-xs"><span>{k}</span><span className="text-muted-foreground">{v}</span></div>
                  <div className="h-2 rounded-full bg-muted"><div className="h-2 rounded-full bg-primary" style={{ width: `${p}%` }} /></div>
                </div>
              ))}
            </div>
            <p className="mt-5 rounded-xl bg-primary/10 p-3 text-xs text-primary">Você está dentro da linha. Pode gastar $31 por dia até o fim do mês.</p>
          </Screen>
        </DemoRow>

        <DemoRow reverse step="Passo 2 · Seus gastos" icon={<Landmark className="h-4 w-4" />} title={<>Gastou? Aparece <span className="text-primary">sozinho</span>.</>} text="Conecte seu banco e cada compra chega direto no app, já na categoria certa. Prefere não conectar? Toque no microfone, diga “gastei 25 no mercado” e a despesa está registrada.">
          <Screen>
            <div className="space-y-3">
              <div className="flex items-center gap-3 rounded-xl border border-border p-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/15 text-primary"><Landmark className="h-4 w-4" /></span>
                <div className="flex-1 text-sm"><p>Restaurante</p><p className="text-xs text-muted-foreground">Do banco · Desejos</p></div>
                <span className="text-sm">-$42.00</span>
              </div>
              <div className="flex items-center gap-3 rounded-xl border border-primary/40 bg-primary/5 p-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground"><Mic className="h-4 w-4" /></span>
                <div className="flex-1 text-sm"><p className="italic">“Gastei 25 no mercado”</p><p className="text-xs text-primary">Registrado · Essenciais</p></div>
                <span className="text-sm">-$25.00</span>
              </div>
              <div className="flex h-10 items-end justify-center gap-1" aria-hidden>
                {[40, 70, 30, 90, 55, 80, 35, 65, 45].map((h, i) => <span key={i} className="w-1.5 rounded-full bg-primary/60" style={{ height: `${h}%` }} />)}
              </div>
            </div>
          </Screen>
        </DemoRow>

        <DemoRow step="Passo 3 · Seu futuro" icon={<TrendingUp className="h-4 w-4" />} title={<>Saiba quanto você vai ter <span className="text-primary">com os anos</span>.</>} text="A progressão mostra para onde o que sobra hoje leva você: em 1, 5, 10 ou 20 anos. Cada mês dentro da linha aproxima você do seu objetivo.">
          <Screen>
            <p className="text-xs text-muted-foreground">Guardando $500 por mês</p>
            <div className="mt-5 flex h-44 items-end gap-3">
              {growth.map(([y, v, h]) => (
                <div key={y} className="flex flex-1 flex-col items-center gap-2">
                  <span className="text-[11px] font-medium">{v}</span>
                  <div className="w-full rounded-t-lg bg-gradient-to-t from-primary/40 to-primary" style={{ height: `${h * 1.2}px` }} />
                  <span className="text-[11px] text-muted-foreground">{y}</span>
                </div>
              ))}
            </div>
          </Screen>
        </DemoRow>
      </div>
    </SalesSection>
  );
}
