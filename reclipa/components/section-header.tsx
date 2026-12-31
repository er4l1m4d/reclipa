import type { ReactNode } from "react";

interface SectionHeaderProps {
  step: string;
  title: string;
  description?: string;
  right?: ReactNode;
}

export function SectionHeader({ step, title, description, right }: SectionHeaderProps) {
  return (
    <header className="anim-fade-up mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
      <div>
        <p className="mb-2 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-blue-bright">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-blue-bright" />
          {step}
        </p>
        <h1 className="text-4xl font-bold tracking-[-0.02em] text-ink md:text-5xl">{title}</h1>
        {description ? (
          <p className="mt-2 max-w-xl text-base text-muted">{description}</p>
        ) : null}
      </div>
      {right}
    </header>
  );
}
