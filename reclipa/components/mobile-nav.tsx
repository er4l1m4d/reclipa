"use client";

import {
  DownloadSimple,
  FilmStrip,
  Question,
  Sparkle,
  SlidersHorizontal,
  UploadSimple,
} from "@phosphor-icons/react";

interface MobileNavProps {
  activeSection: string;
  onNavigate: (section: string) => void;
}

const navItems = [
  { id: "upload", label: "Upload", icon: UploadSimple },
  { id: "clips", label: "Clips", icon: FilmStrip },
  { id: "export", label: "Export", icon: DownloadSimple },
  { id: "references", label: "References", icon: Sparkle },
  { id: "profiles", label: "Profiles", icon: SlidersHorizontal },
  { id: "help", label: "Help", icon: Question },
];

export function MobileNav({ activeSection, onNavigate }: MobileNavProps) {
  return (
    <nav className="fixed bottom-0 z-40 flex h-16 w-full items-center justify-around border-t border-line bg-raised/95 px-2 backdrop-blur-xl md:hidden">
      {navItems.map((item) => {
        const isActive = activeSection === item.id;
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            aria-current={isActive ? "page" : undefined}
            className={`relative flex h-full w-16 cursor-pointer flex-col items-center justify-center gap-1 transition-colors ${
              isActive ? "text-blue-bright" : "text-muted hover:text-body"
            }`}
          >
            {isActive && <span aria-hidden="true" className="absolute top-0 h-0.5 w-8 rounded-b-full bg-blue-bright" />}
            <Icon size={20} weight={isActive ? "fill" : "regular"} />
            <span className={`text-[10px] ${isActive ? "font-semibold" : "font-medium"}`}>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
