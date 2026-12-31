"use client";

import { formatTime } from "@/lib/format-time";
import type { Clip, TranscriptSegment } from "@/types";

interface ClipsTimelineProps {
  clips: (Clip & { _id: string })[];
  transcript: TranscriptSegment[];
  selectedClipId: string | null;
  onSelect: (id: string) => void;
}

export function ClipsTimeline({ clips, transcript, selectedClipId, onSelect }: ClipsTimelineProps) {
  const duration = Math.max(
    1,
    ...clips.map((c) => c.end),
    ...transcript.map((s) => s.end)
  );

  return (
    <div className="panel anim-fade-up mb-8 rounded-2xl p-4" style={{ animationDelay: "0.04s" }}>
      <div className="mb-3 flex items-center justify-between">
        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-blue-bright">Timeline</span>
        <span className="font-mono text-[11px] text-faint">{formatTime(duration)}</span>
      </div>
      <div className="relative h-16 overflow-hidden rounded-xl bg-base">
        {transcript.length > 0 ? (
          <div className="absolute inset-x-0 top-0 flex h-full items-end gap-px px-1 pb-1">
            {transcript.map((s, i) => {
              const w = Math.max(0.4, ((s.end - s.start) / duration) * 100);
              return (
                <span
                  key={s.id ?? i}
                  className="block flex-none rounded-sm bg-line-strong/70"
                  style={{ width: `${w}%`, height: "28%" }}
                />
              );
            })}
          </div>
        ) : null}
        {clips.map((c) => {
          const left = (c.start / duration) * 100;
          const width = Math.max(2, ((c.end - c.start) / duration) * 100);
          const selected = selectedClipId === c._id;
          return (
            <button
              key={c._id}
              onClick={() => onSelect(c._id)}
              title={c.title}
              className={`absolute top-1 flex h-[52%] items-center overflow-hidden rounded-md border px-1.5 text-left text-[11px] transition-colors ${
                selected
                  ? "z-10 border-blue-bright bg-blue-bright/80 text-base"
                  : "border-ember/50 bg-ember/30 text-ink hover:bg-ember/50"
              }`}
              style={{ left: `${left}%`, width: `${width}%` }}
            >
              <span className="truncate">{c.title}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
