"use client";

import { useMemo, useState } from "react";
import { SectionHeader } from "@/components/section-header";
import { ClipsTimeline } from "@/components/clips-timeline";
import { ClipPreview } from "@/components/clip-preview";
import {
  Check,
  CheckCircle,
  CircleNotch,
  FilmStrip,
  SlidersHorizontal,
  Sparkle,
  UploadSimple,
  X,
} from "@phosphor-icons/react";
import { STRATEGIC_ANGLES } from "@/lib/constants";
import { formatTime, formatTimePrecise } from "@/lib/format-time";
import type { Clip, TranscriptSegment } from "@/types";

interface ClipsSectionProps {
  transcript: TranscriptSegment[];
  clips: (Clip & { _id: string })[];
  approvedClips: (Clip & { _id: string })[];
  selectedClipId: string | null;
  setSelectedClipId: (id: string | null) => void;
  findClips: () => void;
  adjustClip: (id: string, field: "start" | "end", delta: number) => void;
  setClipRange: (id: string, start: number, end: number) => void;
  approveClip: (id: string) => void;
  deleteClip: (id: string) => void;
  stage: string;
  agencyRules: string;
  setAgencyRules: (v: string) => void;
  strategicAngle: string;
  setStrategicAngle: (v: string) => void;
  setActiveSection: (s: string) => void;
  videoFile?: File | null;
}

function ScoreBadge({ score, className = "" }: { score: number; className?: string }) {
  return (
    <span
      className={`rounded-lg px-2.5 py-1 font-mono text-xs font-semibold ${
        score > 8
          ? "bg-blue-bright/15 text-blue-bright"
          : score >= 5
            ? "bg-container text-body"
            : "bg-danger/10 text-danger"
      } ${className}`}
    >
      {score.toFixed(1)}
    </span>
  );
}

export function ClipsSection({
  transcript, clips, approvedClips, selectedClipId, setSelectedClipId,
  findClips, setClipRange, approveClip, deleteClip, stage,
  agencyRules, setAgencyRules,
  strategicAngle, setStrategicAngle, setActiveSection, videoFile,
}: ClipsSectionProps) {
  const [minScore, setMinScore] = useState(0);
  const [showFilter, setShowFilter] = useState(false);

  const filteredClips = useMemo(
    () => (minScore > 0 ? clips.filter((c) => c.composite_score >= minScore) : clips),
    [clips, minScore],
  );

  if (transcript.length === 0) {
    return (
      <div>
        <SectionHeader step="02 · Select" title="Clips" description="Scored moments from your transcript. Approve the keepers." />
        <div className="panel anim-scale-in rounded-2xl p-12 text-center md:p-16">
        <span className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-line bg-container/50 text-muted">
          <FilmStrip size={26} />
        </span>
        <h2 className="mb-2 text-2xl font-semibold tracking-[-0.01em] text-ink">No transcript yet</h2>
        <p className="mx-auto mb-6 max-w-sm text-sm text-muted">
          Upload a file or paste a link first. Reclipa needs a transcript to find clips.
        </p>
        <button
          onClick={() => setActiveSection("upload")}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-blue-bright px-6 py-3 text-sm font-semibold text-base transition-all duration-200 hover:bg-blue-soft active:scale-[0.98]"
        >
          <UploadSimple size={16} weight="bold" />
          Go to upload
        </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <SectionHeader
        step="02 · Select"
        title="Clips"
        description="Scored moments from your transcript. Approve the keepers."
        right={
    <div className="flex items-center gap-3">
              {/* Filter */}
              <div className="relative">
                <button
                  onClick={() => setShowFilter(!showFilter)}
                  aria-expanded={showFilter}
                  aria-haspopup="true"
                  className={`flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-all duration-200 ${
                    showFilter || minScore > 0
                      ? "border-blue/40 bg-blue/10 text-blue-soft"
                      : "border-line text-muted hover:border-line-strong hover:text-ink"
                  }`}
                >
                  <SlidersHorizontal size={15} />
                  {minScore > 0 ? `Score ${minScore}+` : "Filter"}
                </button>
                {showFilter && (
                  <div className="panel anim-scale-in absolute right-0 top-full z-50 mt-2 w-56 rounded-xl p-4 shadow-xl">
                    <p className="mb-3 text-xs font-medium text-muted">Minimum score</p>
                    <div className="flex gap-1.5">
                      {[0, 5, 6, 7, 8, 9].map((s) => (
                        <button
                          key={s}
                          onClick={() => { setMinScore(s); setShowFilter(false); }}
                          className={`flex-1 cursor-pointer rounded-lg px-2 py-1.5 text-xs font-medium transition-colors ${
                            minScore === s
                              ? "bg-blue-bright text-base"
                              : "bg-container text-body hover:bg-elevated"
                          }`}
                        >
                          {s === 0 ? "All" : `${s}+`}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <button
                onClick={findClips}
                className="flex cursor-pointer items-center gap-2 rounded-xl bg-blue-bright px-5 py-2.5 text-sm font-semibold text-base transition-all duration-200 hover:bg-blue-soft active:scale-[0.98]"
              >
                Find clips
              </button>
            </div>
        }
      />

      <ClipsTimeline
        clips={clips}
        transcript={transcript}
        selectedClipId={selectedClipId}
        onSelect={(id) => setSelectedClipId(id)}
        setRange={setClipRange}
      />

      {/* Rules bar */}
      <div className="panel anim-fade-up mb-8 rounded-2xl p-5" style={{ animationDelay: "0.06s" }}>
        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="angle" className="sr-only">Strategic angle</label>
          <select
            id="angle"
            value={strategicAngle}
            onChange={(e) => setStrategicAngle(e.target.value)}
            className="max-w-full cursor-pointer rounded-xl border border-line bg-base/70 px-4 py-2.5 text-xs text-ink outline-none transition-colors focus:border-blue-bright/50"
          >
            {STRATEGIC_ANGLES.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
          </select>
          <label htmlFor="agency-rules-bar" className="sr-only">Agency rules</label>
          <input
            id="agency-rules-bar"
            type="text"
            placeholder="Agency rules (optional)"
            value={agencyRules}
            onChange={(e) => setAgencyRules(e.target.value)}
            className="min-w-[200px] flex-1 rounded-xl border border-line bg-base/70 px-4 py-2.5 text-xs text-ink outline-none transition-colors placeholder:text-faint focus:border-blue-bright/50"
          />
          <p className="hidden font-mono text-[11px] text-faint lg:block">J / L trim start · I / O trim end</p>
        </div>
      </div>

      <ClipPreview videoFile={videoFile ?? null} clip={clips.find((c) => c._id === selectedClipId) ?? null} transcript={transcript} />

      {/* Clips grid */}
      {filteredClips.length > 0 && (
        <div className="mb-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredClips.map((clip) => {
            const duration = clip.end - clip.start;
            const isSelected = selectedClipId === clip._id;
            return (
              <article
                key={clip._id}
                onClick={() => setSelectedClipId(isSelected ? null : clip._id)}
                className={`panel anim-fade-up group cursor-pointer overflow-hidden rounded-2xl transition-all duration-300 ${
                  isSelected
                    ? "border-blue-bright/40 shadow-[0_0_28px_rgb(123_163_232/0.12)]"
                    : "hover:border-line-strong"
                }`}
              >
                {/* Thumbnail */}
                <div className="relative aspect-video overflow-hidden border-b border-line/60 bg-container/40">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <FilmStrip size={30} className="text-faint/50" />
                  </div>
                  <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-base/80 via-transparent to-transparent" />
                  <span className="absolute bottom-2 right-2 rounded-lg border border-white/10 bg-black/60 px-2 py-1 font-mono text-[11px] text-ink backdrop-blur-sm">
                    {formatTime(duration)}
                  </span>
                  <ScoreBadge score={clip.composite_score} className="absolute left-2 top-2 backdrop-blur-sm" />
                </div>

                {/* Body */}
                <div className="p-4">
                  <h3 className="mb-1 truncate text-sm font-medium text-ink">{clip.title}</h3>
                  <p className="font-mono text-[11px] text-faint">
                    {formatTimePrecise(clip.start)} → {formatTimePrecise(clip.end)}
                  </p>

                  {(clip.hook_score != null || clip.retain_score != null || clip.rule_score != null) && (
                    <div className="mt-3 flex flex-wrap gap-1.5 font-mono text-[10px]">
                      {clip.hook_score != null && (
                        <span className="rounded-md bg-container px-2 py-1 text-muted">hook {clip.hook_score}</span>
                      )}
                      {clip.retain_score != null && (
                        <span className="rounded-md bg-container px-2 py-1 text-muted">retain {clip.retain_score}</span>
                      )}
                      {clip.rule_score != null && (
                        <span className="rounded-md bg-container px-2 py-1 text-muted">rule {clip.rule_score}</span>
                      )}
                    </div>
                  )}

                  {clip.reason && (
                    <p className="mt-2.5 line-clamp-2 text-[11px] italic leading-relaxed text-muted">{clip.reason}</p>
                  )}

                  <div className="mt-4 flex gap-2">
                    <button
                      onClick={(e) => { e.stopPropagation(); approveClip(clip._id); }}
                      className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-blue-bright px-3 py-2 text-xs font-semibold text-base transition-all duration-200 hover:bg-blue-soft active:scale-[0.98]"
                    >
                      <Check size={13} weight="bold" />
                      Approve
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); deleteClip(clip._id); }}
                      className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-line px-3 py-2 text-xs font-medium text-muted transition-colors hover:border-line-strong hover:text-ink"
                    >
                      <X size={13} weight="bold" />
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Analysing */}
      {stage === "analysing" && (
        <div className="panel anim-fade-up mb-10 rounded-2xl p-8 text-center" role="status">
          <CircleNotch size={30} className="mx-auto mb-4 block animate-spin text-blue-bright" />
          <p className="mb-4 text-sm text-muted">Analysing the transcript for highlight moments</p>
          <div className="progress-bar mx-auto max-w-sm">
            <div className="progress-bar-fill indeterminate" />
          </div>
        </div>
      )}

      {/* No clips */}
      {clips.length === 0 && stage !== "analysing" && (
        <div className="panel anim-fade-up rounded-2xl p-12 text-center">
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-container/50 text-muted">
            <FilmStrip size={24} />
          </span>
          <p className="mb-1 text-sm font-medium text-ink">No clips found</p>
          <p className="text-xs text-muted">Adjust the filter, or run Find clips again on the transcript.</p>
        </div>
      )}

      {/* Approved */}
      {approvedClips.length > 0 && (
        <div className="anim-fade-up">
          <div className="mb-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-line" />
            <h2 className="flex items-center gap-2 text-sm font-semibold text-blue-soft">
              <CheckCircle size={16} weight="fill" />
              Approved ({approvedClips.length})
            </h2>
            <span className="h-px flex-1 bg-line" />
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {approvedClips.map((clip) => (
              <article
                key={clip._id}
                className="panel overflow-hidden rounded-2xl border-blue/25 transition-colors duration-300 hover:border-blue/40"
              >
                <div className="relative aspect-video overflow-hidden border-b border-line/60 bg-container/40">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <CheckCircle size={28} weight="fill" className="text-blue/30" />
                  </div>
                  <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-base/70 via-transparent to-transparent" />
                  <span className="absolute bottom-2 right-2 rounded-lg border border-white/10 bg-black/60 px-2 py-1 font-mono text-[11px] text-ink backdrop-blur-sm">
                    {formatTime(clip.end - clip.start)}
                  </span>
                  <ScoreBadge score={clip.composite_score} className="absolute left-2 top-2 backdrop-blur-sm" />
                </div>
                <div className="p-4">
                  <h3 className="mb-1 truncate text-sm font-medium text-ink">{clip.title}</h3>
                  <p className="font-mono text-[11px] text-faint">
                    {formatTimePrecise(clip.start)} → {formatTimePrecise(clip.end)}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
