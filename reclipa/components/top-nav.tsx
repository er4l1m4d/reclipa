"use client";

import { LogoMark } from "@/components/logo";

interface TopNavProps {
  actions?: React.ReactNode;
}

export function TopNav({ actions }: TopNavProps) {
  return (
    <>
      <header className="fixed top-0 z-40 flex h-16 w-full items-center border-b border-line bg-base/85 px-4 backdrop-blur-xl md:hidden">
        <LogoMark size={24} className="text-ink" />
        <span className="ml-2 text-sm font-semibold tracking-[-0.01em] text-ink">Reclipa</span>
      </header>

      {actions && (
        <header className="sticky top-0 z-30 hidden h-16 items-center justify-end border-b border-line bg-base/85 px-6 backdrop-blur-xl md:flex">
          <div className="flex items-center gap-3">{actions}</div>
        </header>
      )}
    </>
  );
}
