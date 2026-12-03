import type { ReactNode } from "react";

export function Eyebrow({ index, label }: { index: string; label: string }) {
  return <p className="sales-eyebrow mb-6 flex items-center gap-3 text-xs uppercase tracking-widest text-muted-foreground"><span className="h-px w-7 bg-muted-foreground" />{index} · {label}</p>;
}

export function SalesSection({ id, index, label, title, intro, children }: { id?: string; index: string; label: string; title: ReactNode; intro?: string; children?: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20 border-t border-border">
      <div className="mx-auto max-w-5xl px-6 py-20 md:py-28">
        <Eyebrow index={index} label={label} />
        <h2 className="max-w-2xl font-heading text-4xl font-medium leading-[1.05] md:text-6xl">{title}</h2>
        {intro && <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg">{intro}</p>}
        {children && <div className="mt-14">{children}</div>}
      </div>
    </section>
  );
}
