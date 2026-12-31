"use client";

import type { ReactNode } from "react";
import {
  ArrowClockwise,
  Export,
  FilmStrip,
  Palette,
  Question,
  SlidersHorizontal,
  UploadSimple,
} from "@phosphor-icons/react";
import { LogoMark } from "@/components/logo";

const NAV = [
  { id: "upload", label: "Source", icon: UploadSimple },
  { id: "clips", label: "Clips", icon: FilmStrip },
  { id: "export", label: "Export", icon: Export },
  { id: "references", label: "Styles", icon: Palette },
  { id: "profiles", label: "Rules", icon: SlidersHorizontal },
  { id: "help", label: "Help", icon: Question },
] as const;

interface AppShellProps {
  section: string;
  onNavigate: (s: string) => void;
  fileName?: string;
  live?: boolean;
  approvedCount?: number;
  onReset?: () => void;
  progress?: number;
  progressLabel?: string;
  children: ReactNode;
}

export function AppShell({ section, onNavigate, fileName, live, approvedCount = 0, onReset, progress, progressLabel, children }: AppShellProps) {
  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="flex h-14 flex-none items-center gap-3 px-4">
        <button onClick={() => onNavigate("upload")} className="flex cursor-pointer items-center gap-2 text-lg font-semibold text-ink">
          <LogoMark size={26} className="text-ember" />
          Reclipa
        </button>
        {fileName ? (
          <div className="ml-2 flex min-w-0 items-center gap-2 border-l border-line pl-4">
            <span className="truncate text-body">{fileName}</span>
          </div>
        ) : null}
        {live && onReset ? (
          <button onClick={onReset} className="ml-1 flex flex-none cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-muted hover:text-ink">
            <ArrowClockwise size={13} weight="bold" />
            Start over
          </button>
        ) : null}
        <button className="btn btn-primary ml-auto" onClick={() => onNavigate("export")} disabled={!fileName}>
          <Export size={16} weight="bold" />
          <span>
            Export{approvedCount ? ` ${approvedCount}` : ""}
            <span className="hidden sm:inline">{approvedCount ? (approvedCount === 1 ? " clip" : " clips") : ""}</span>
          </span>
        </button>
      </header>

      {typeof progress === "number" && progress > 0 ? (
        <div className="flex flex-none items-center gap-3 px-4 pb-1" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)} aria-label="Clipping progress">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-container">
            <div className="h-full rounded-full bg-blue-bright transition-[width] duration-300" style={{ width: `${Math.min(100, progress)}%` }} />
          </div>
          <span className="w-24 text-right font-mono text-[11px] tabular-nums text-muted">
            {progressLabel ? `${progressLabel} · ` : ""}{Math.round(progress)}%
          </span>
        </div>
      ) : null}

      <div className="flex min-h-0 flex-1 flex-col-reverse md:flex-row">
        <nav aria-label="Main" className="flex flex-none justify-between gap-1 px-2 py-2 md:w-[76px] md:flex-col md:justify-start">
          {NAV.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => onNavigate(id)}
              aria-current={section === id ? "page" : undefined}
              className={`flex flex-1 cursor-pointer flex-col items-center gap-1 rounded-xl py-2 text-xs transition-colors md:flex-none ${
                section === id ? "bg-raised text-ink" : "text-muted hover:bg-panel hover:text-ink"
              }`}
            >
              <Icon size={20} weight={section === id ? "fill" : "regular"} className={section === id ? "text-ember" : ""} />
              {label}
            </button>
          ))}
        </nav>
        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto px-2 pb-2 md:pl-0">{children}</main>
      </div>
    </div>
  );
}
