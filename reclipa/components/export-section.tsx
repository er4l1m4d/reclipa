"use client";

import { SectionHeader } from "@/components/section-header";

import {
  CheckCircle,
  CircleNotch,
  DownloadSimple,
  FilmStrip,
  Info,
  MonitorPlay,
} from "@phosphor-icons/react";
import { formatTime, formatTimePrecise } from "@/lib/format-time";
import { applySmartPadding } from "@/lib/apply-smart-padding";
import { generateSRT } from "@/lib/export-srt";
import { generateFCPXML } from "@/lib/export-fcpxml";
import { generateEDL } from "@/lib/export-edl";
import type { Clip, TranscriptSegment } from "@/types";

interface RenderProgress {
  current: number;
  total: number;
  title: string;
}

interface ExportSectionProps {
  approvedClips: (Clip & { _id: string })[];
  transcript: TranscriptSegment[];
  exportFileName: string;
  setExportFileName: (v: string) => void;
  setActiveSection: (s: string) => void;
  ffmpegAvailable?: boolean;
  videoFile?: File | null;
  stage?: string;
  onRenderClips?: () => void;
  renderProgress?: RenderProgress | null;
  renderedClips?: { blob: Blob; title: string }[];
}

export function ExportSection({
  approvedClips, transcript, exportFileName, setExportFileName, setActiveSection,
  ffmpegAvailable, videoFile, stage, onRenderClips, renderProgress, renderedClips,
}: ExportSectionProps) {
  if (approvedClips.length === 0) {
    return (
      <div>
        <SectionHeader step="03 · Export" title="Export" description="Render vertical MP4s on the Reclipa VM, or hand the cuts to your editor." />
        <div className="panel anim-scale-in rounded-2xl p-12 text-center md:p-16">
        <span className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-line bg-container/50 text-muted">
          <DownloadSimple size={26} />
        </span>
        <h2 className="mb-2 text-2xl font-semibold tracking-[-0.01em] text-ink">No approved clips yet</h2>
        <p className="mx-auto mb-6 max-w-sm text-sm text-muted">
          Approve clips in the Clips section first, then export them here.
        </p>
        <button
          onClick={() => setActiveSection("clips")}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-blue-bright px-6 py-3 text-sm font-semibold text-base transition-all duration-200 hover:bg-blue-soft active:scale-[0.98]"
        >
          <FilmStrip size={16} weight="bold" />
          Go to clips
        </button>
        </div>
      </div>
    );
  }

  const formats = [
    {
      format: ".SRT",
      compatible: "CapCut, Premiere, DaVinci",
      requires: "Nothing",
      action: () => { const p = approvedClips.map((c) => applySmartPadding(c, transcript)); generateSRT(p); },
      disabled: false,
    },
    {
      format: ".FCPXML",
      compatible: "Premiere Pro",
      requires: "Source filename",
      action: () => { if (!exportFileName.trim()) return; const p = approvedClips.map((c) => applySmartPadding(c, transcript)); generateFCPXML(p, exportFileName.trim()); },
      disabled: !exportFileName.trim(),
    },
    {
      format: ".EDL",
      compatible: "Legacy NLEs",
      requires: "Source filename",
      action: () => { if (!exportFileName.trim()) return; const p = approvedClips.map((c) => applySmartPadding(c, transcript)); generateEDL(p, exportFileName.trim()); },
      disabled: !exportFileName.trim(),
    },
  ];

  return (
    <div>
      <SectionHeader
        step="03 · Export"
        title="Export"
        description="Render vertical MP4s on the Reclipa VM, or hand the cuts to your editor."
        right={
          <span className="flex w-fit items-center gap-2 rounded-full border border-blue/25 bg-blue/10 px-4 py-2 text-xs font-semibold text-blue-soft">
            <CheckCircle size={14} weight="fill" />
            {approvedClips.length} clip{approvedClips.length !== 1 ? "s" : ""} ready
          </span>
        }
      />

      {/* Render MP4 */}
      {videoFile && (
        <section className="panel anim-fade-up mb-6 rounded-2xl p-6" style={{ animationDelay: "0.06s" }}>
          <div className="mb-5 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-container text-blue-bright">
              <MonitorPlay size={18} />
            </span>
            <div>
              <h2 className="text-base font-semibold text-ink">Render MP4 clips</h2>
              <p className="text-xs text-muted">Approved clips become individual video files, right here</p>
            </div>
          </div>

          {stage === "rendering" && renderProgress && (
            <div className="mb-5">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs text-muted">
                  Rendering clip {renderProgress.current} of {renderProgress.total}
                  {renderProgress.title ? ` · ${renderProgress.title}` : ""}
                </span>
                <span className="font-mono text-xs font-semibold text-blue-soft">
                  {Math.round((renderProgress.current / renderProgress.total) * 100)}%
                </span>
              </div>
              <div className="progress-bar">
                <div className="progress-bar-fill" style={{ width: `${(renderProgress.current / renderProgress.total) * 100}%` }} />
              </div>
            </div>
          )}

          {stage === "render-complete" && renderedClips && renderedClips.length > 0 && (
            <div className="mb-5 rounded-xl border border-blue/20 bg-blue/[0.06] p-4">
              <p className="mb-3 flex items-center gap-2 text-sm font-medium text-blue-soft">
                <CheckCircle size={15} weight="fill" />
                Rendered {renderedClips.length} clip{renderedClips.length !== 1 ? "s" : ""}
              </p>
              <div className="flex flex-wrap gap-2">
                {renderedClips.map((clip, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      const url = URL.createObjectURL(clip.blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `${clip.title}.mp4`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-blue/25 bg-blue/10 px-3 py-1.5 font-mono text-xs font-medium text-blue-soft transition-colors hover:bg-blue/20"
                  >
                    <DownloadSimple size={13} />
                    {clip.title}.mp4
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            onClick={onRenderClips}
            disabled={stage === "rendering"}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-bright px-6 py-3.5 text-sm font-semibold text-base transition-all duration-200 hover:bg-blue-soft active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {stage === "rendering" && <CircleNotch size={16} className="animate-spin" />}
            {stage === "rendering" ? "Rendering" : stage === "render-complete" ? "Render again" : "Render video clips"}
          </button>
        </section>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left */}
        <div className="flex flex-col gap-6 xl:col-span-8">
          {/* Approved list */}
          <section className="panel anim-fade-up rounded-2xl p-6" style={{ animationDelay: "0.12s" }}>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-base font-semibold text-ink">Approved clips</h2>
              <span className="rounded-full bg-container px-3 py-1 font-mono text-[11px] font-semibold text-body">
                {approvedClips.length}
              </span>
            </div>
            <div className="space-y-2.5">
              {approvedClips.map((clip) => (
                <div
                  key={clip._id}
                  className="group flex items-center justify-between gap-3 rounded-xl border border-line bg-base/50 p-4 transition-colors hover:border-line-strong"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-base text-blue-bright">
                      <FilmStrip size={15} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">{clip.title}</p>
                      <p className="font-mono text-[11px] text-faint">
                        {formatTimePrecise(clip.start)} → {formatTimePrecise(clip.end)} · {formatTime(clip.end - clip.start)}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-lg px-2.5 py-1 font-mono text-xs font-semibold ${
                      clip.composite_score > 8
                        ? "bg-blue-bright/15 text-blue-bright"
                        : clip.composite_score >= 5
                          ? "bg-container text-body"
                          : "bg-danger/10 text-danger"
                    }`}
                  >
                    {clip.composite_score.toFixed(1)}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Formats */}
          <section className="panel anim-fade-up overflow-x-auto rounded-2xl p-6" style={{ animationDelay: "0.18s" }}>
            <h2 className="mb-5 text-base font-semibold text-ink">Editor exports</h2>
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line text-[11px] font-medium uppercase tracking-wider text-faint">
                  <th className="pb-3 pr-4">Format</th>
                  <th className="pb-3 pr-4">Compatible with</th>
                  <th className="pb-3 pr-4">Requires</th>
                  <th className="pb-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {formats.map((fmt) => (
                  <tr key={fmt.format} className="border-b border-line/50 transition-colors last:border-0 hover:bg-white/[0.02]">
                    <td className="py-4 pr-4">
                      <span className="font-mono font-semibold text-ink">{fmt.format}</span>
                    </td>
                    <td className="py-4 pr-4 text-xs text-muted">{fmt.compatible}</td>
                    <td className="py-4 pr-4 text-xs text-muted">{fmt.requires}</td>
                    <td className="py-4 text-right">
                      <button
                        onClick={fmt.action}
                        disabled={fmt.disabled}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-blue/25 bg-blue/10 px-4 py-2 text-xs font-medium text-blue-soft transition-colors hover:bg-blue/20 disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <DownloadSimple size={13} />
                        Download
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>

        {/* Right: settings */}
        <div className="anim-fade-up xl:col-span-4" style={{ animationDelay: "0.24s" }}>
          <section className="panel sticky top-24 rounded-2xl p-6">
            <h2 className="mb-5 text-base font-semibold text-ink">Editor settings</h2>

            <div className="space-y-5">
              <div>
                <label htmlFor="export-filename" className="mb-1.5 block text-xs font-medium text-body">
                  Source filename
                </label>
                <input
                  id="export-filename"
                  type="text"
                  placeholder="episode-42.mp4"
                  value={exportFileName}
                  onChange={(e) => setExportFileName(e.target.value)}
                  className="w-full rounded-xl border border-line bg-base/70 px-4 py-3 font-mono text-sm text-ink outline-none transition-colors placeholder:text-faint focus:border-blue-bright/50"
                />
                <p className="mt-1.5 flex items-center gap-1 text-[11px] text-faint">
                  <Info size={12} />
                  Required for FCPXML and EDL
                </p>
              </div>

              <button
                onClick={() => { const p = approvedClips.map((c) => applySmartPadding(c, transcript)); generateSRT(p); }}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-bright px-6 py-3.5 text-sm font-semibold text-base transition-all duration-200 hover:bg-blue-soft active:scale-[0.98]"
              >
                <DownloadSimple size={16} weight="bold" />
                Export SRT
              </button>

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setActiveSection("clips")}
                  className="cursor-pointer rounded-xl border border-line px-4 py-2.5 text-xs font-medium text-muted transition-colors hover:border-line-strong hover:text-ink"
                >
                  Back to clips
                </button>
                <button
                  onClick={() => setActiveSection("upload")}
                  className="cursor-pointer rounded-xl border border-line px-4 py-2.5 text-xs font-medium text-muted transition-colors hover:border-line-strong hover:text-ink"
                >
                  Upload more
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
