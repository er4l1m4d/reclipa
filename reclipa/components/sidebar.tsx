"use client";

import {
  DownloadSimple,
  FilmStrip,
  Question,
  Sparkle,
  SlidersHorizontal,
  UploadSimple,
} from "@phosphor-icons/react";
import { LogoMark } from "@/components/logo";

interface SidebarProps {
  activeSection: string;
  onNavigate: (section: string) => void;
  collapsed: boolean;
  onCollapse: (v: boolean) => void;
}

const navItems = [
  { id: "upload", label: "Upload", icon: UploadSimple },
  { id: "clips", label: "Clips", icon: FilmStrip },
  { id: "export", label: "Export", icon: DownloadSimple },
  { id: "references", label: "References", icon: Sparkle },
  { id: "profiles", label: "Profiles", icon: SlidersHorizontal },
  { id: "help", label: "Help", icon: Question },
];

export function Sidebar({ activeSection, onNavigate, collapsed, onCollapse }: SidebarProps) {
  return (
    <aside
      className={`fixed bottom-0 left-0 top-0 z-50 hidden flex-col border-r border-line bg-raised transition-all duration-300 md:flex ${
        collapsed ? "w-16" : "w-panel-sidebar"
      }`}
    >
      {/* Header */}
      <div className={`flex h-16 items-center border-b border-line ${collapsed ? "justify-center" : "px-5"}`}>
        <button
          onClick={() => onCollapse(!collapsed)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="flex cursor-pointer items-center gap-2.5 text-ink transition-colors hover:text-blue-soft"
        >
          <LogoMark size={26} />
          {!collapsed && <span className="text-base font-semibold tracking-[-0.01em] text-ink">Reclipa</span>}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex flex-1 flex-col gap-1 px-3 py-4">
        {navItems.map((item) => {
          const isActive = activeSection === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? "page" : undefined}
              title={collapsed ? item.label : undefined}
              className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
                collapsed ? "justify-center px-0" : ""
              } ${
                isActive
                  ? "bg-container text-ink"
                  : "text-muted hover:bg-white/[0.03] hover:text-ink"
              }`}
            >
              <Icon
                size={18}
                weight={isActive ? "fill" : "regular"}
                className={isActive ? "text-blue-bright" : ""}
              />
              {!collapsed && <span>{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* Footer */}
      <div className={`border-t border-line px-3 py-4 ${collapsed ? "flex justify-center" : ""}`}>
        <p className={`font-mono text-[11px] text-faint ${collapsed ? "" : "px-3"}`}>Reclipa · v0.1</p>
      </div>
    </aside>
  );
}
