"use client";

import { Check, Globe, Plus, SlidersHorizontal, Sparkle } from "@phosphor-icons/react";
import { STRATEGIC_ANGLES } from "@/lib/constants";
import { SectionHeader } from "@/components/section-header";

interface ProfilesSectionProps {
  agencyRules: string;
  setAgencyRules: (v: string) => void;
  strategicAngle: string;
  setStrategicAngle: (v: string) => void;
  isSaving?: boolean;
}

const RULE_EXAMPLES = [
  "Keep clips under 60 seconds",
  "Prioritise guest reactions",
  "Start with a hook in the first 3 seconds",
  "Skip slow intros",
];

export function ProfilesSection({
  agencyRules, setAgencyRules, strategicAngle, setStrategicAngle, isSaving,
}: ProfilesSectionProps) {
  return (
    <div>
      {/* Header */}
      <SectionHeader
        step="05 · Rules"
        title="Clipping rules"
        description="Set your strategic angle and any agency rules. Every Find clips run uses them."
        right={
          isSaving !== undefined ? (
            <span className="flex items-center gap-1.5 font-mono text-[11px] text-faint" role="status">
              <span className={`inline-block h-1.5 w-1.5 rounded-full ${isSaving ? "animate-pulse bg-body" : "bg-blue-bright"}`} />
              {isSaving ? "Saving" : "Saved"}
            </span>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Agency rules */}
        <section className="panel anim-fade-up rounded-2xl p-6 lg:col-span-7" style={{ animationDelay: "0.06s" }}>
          <div className="mb-5 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-container text-blue-bright">
              <SlidersHorizontal size={18} />
            </span>
            <div>
              <h2 className="text-base font-semibold text-ink">Agency rules</h2>
              <p className="text-xs text-muted">Custom clipping guidelines the AI follows</p>
            </div>
          </div>
          <label htmlFor="agency-rules" className="sr-only">Agency rules</label>
          <textarea
            id="agency-rules"
            placeholder={"Paste your clipping rules here\n\nExample:\n- Keep clips under 60 seconds\n- Prioritize guest reactions\n- Start with a hook in the first 3 seconds"}
            value={agencyRules}
            onChange={(e) => setAgencyRules(e.target.value)}
            rows={14}
            className="w-full resize-none rounded-xl border border-line bg-base/70 px-4 py-3 font-mono text-sm leading-relaxed text-ink outline-none transition-colors placeholder:text-faint focus:border-blue-bright/50"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            {RULE_EXAMPLES.map((rule) => (
              <button
                key={rule}
                type="button"
                disabled={agencyRules.includes(rule)}
                onClick={() => setAgencyRules(`${agencyRules.trimEnd()}${agencyRules.trim() ? "\n" : ""}${rule}`)}
                className="btn !min-h-8 !px-3 !text-xs !font-normal disabled:opacity-40"
              >
                <Plus size={13} /> {rule}
              </button>
            ))}
          </div>
        </section>

        {/* Right column */}
        <div className="flex flex-col gap-5 lg:col-span-5">
          {/* Strategic angle */}
          <section className="panel anim-fade-up rounded-2xl p-6" style={{ animationDelay: "0.12s" }}>
            <div className="mb-5 flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-container text-blue-bright">
                <Sparkle size={18} weight="fill" />
              </span>
              <div>
                <h2 className="text-base font-semibold text-ink">Strategic angle</h2>
                <p className="text-xs text-muted">What the AI optimizes for</p>
              </div>
            </div>
            <div className="space-y-3" role="radiogroup" aria-label="Strategic angle">
              {STRATEGIC_ANGLES.map((angle) => {
                const selected = strategicAngle === angle.value;
                const desc = angle.value.split(" — ")[1];
                const descText = desc ? desc.charAt(0).toUpperCase() + desc.slice(1) : undefined;
                return (
                  <button
                    key={angle.value}
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setStrategicAngle(angle.value)}
                    className={`flex w-full cursor-pointer items-start justify-between gap-3 rounded-xl border p-4 text-left transition-all duration-200 ${
                      selected
                        ? "border-blue/40 bg-blue/[0.08]"
                        : "border-line bg-base/50 hover:border-line-strong"
                    }`}
                  >
                    <span>
                      <span className={`block text-sm font-semibold ${selected ? "text-ink" : "text-body"}`}>
                        {angle.label}
                      </span>
                      {descText && <span className="mt-0.5 block text-xs leading-relaxed text-muted">{descText}</span>}
                    </span>
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                        selected ? "border-blue-bright bg-blue-bright text-base" : "border-line-strong"
                      }`}
                    >
                      {selected && <Check size={11} weight="bold" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Sync note */}
          <section className="panel anim-fade-up flex items-center gap-3 rounded-2xl p-5" style={{ animationDelay: "0.18s" }}>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-container text-blue-bright">
              <Globe size={16} />
            </span>
            <p className="text-xs leading-relaxed text-muted">
              Rules and settings save to your account automatically and sync to any device you sign in from.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
