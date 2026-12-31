import type { ReactNode } from "react";

interface SectionHeaderProps {
  step?: string;
  title: string;
  description?: string;
  right?: ReactNode;
}

export function SectionHeader({ title, description, right }: SectionHeaderProps) {
  return (
    <header className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
      <div>
        <h1 className="text-4xl font-bold tracking-[-0.02em] text-ink md:text-5xl">{title}</h1>
        {description ? (
          <p className="mt-2 max-w-xl text-base text-muted">{description}</p>
        ) : null}
      </div>
      {right}
    </header>
  );
}
