"use client";

import { useCallback, useEffect, useState } from "react";

export interface StyleJson {
  version: number;
  name: string;
  [key: string]: unknown;
}

export interface Profile {
  agencyRules: string;
  strategicAngle: string;
  activeStyle: StyleJson | null;
}

const STORAGE_KEY = "clipmatic.profile.v1";
const SAVE_DELAY_MS = 400;

const DEFAULT_PROFILE: Profile = {
  agencyRules: "",
  strategicAngle: "Viral Pacing — prioritize hooks, energy, and scroll-stopping moments.",
  activeStyle: null,
};

function readStored(): Profile {
  if (typeof window === "undefined") return DEFAULT_PROFILE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw) as Partial<Profile>;
    return {
      agencyRules: typeof parsed.agencyRules === "string" ? parsed.agencyRules : DEFAULT_PROFILE.agencyRules,
      strategicAngle: typeof parsed.strategicAngle === "string" ? parsed.strategicAngle : DEFAULT_PROFILE.strategicAngle,
      activeStyle: parsed.activeStyle ?? null,
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function useProfile(): Profile & {
  setAgencyRules: (v: string) => void;
  setStrategicAngle: (v: string) => void;
  setActiveStyle: (s: StyleJson | null) => void;
  isSaving: boolean;
} {
  const [agencyRules, setAgencyRulesState] = useState(DEFAULT_PROFILE.agencyRules);
  const [strategicAngle, setStrategicAngleState] = useState(DEFAULT_PROFILE.strategicAngle);
  const [activeStyle, setActiveStyleState] = useState<StyleJson | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const stored = readStored();
    setAgencyRulesState(stored.agencyRules);
    setStrategicAngleState(stored.strategicAngle);
    setActiveStyleState(stored.activeStyle);
  }, []);

  useEffect(() => {
    setIsSaving(true);
    const timer = setTimeout(() => {
      try {
        const next: Profile = { agencyRules, strategicAngle, activeStyle };
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* storage unavailable */
      } finally {
        setIsSaving(false);
      }
    }, SAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [agencyRules, strategicAngle, activeStyle]);

  const setAgencyRules = useCallback((v: string) => setAgencyRulesState(v), []);
  const setStrategicAngle = useCallback((v: string) => setStrategicAngleState(v), []);
  const setActiveStyle = useCallback((s: StyleJson | null) => setActiveStyleState(s), []);

  return { agencyRules, strategicAngle, activeStyle, setAgencyRules, setStrategicAngle, setActiveStyle, isSaving };
}
