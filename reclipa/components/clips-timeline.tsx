"use client";

import { useRef, useState } from "react";
import { formatTime } from "@/lib/format-time";
import type { Clip, TranscriptSegment } from "@/types";

interface ClipsTimelineProps {
  clips: (Clip & { _id: string })[];
  transcript: TranscriptSegment[];
  selectedClipId: string | null;
  onSelect: (id: string) => void;
  setRange: (id: string, start: number, end: number) => void;
}

export function ClipsTimeline({ clips, transcript, selectedClipId, onSelect, setRange }: ClipsTimelineProps) {
  const track = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<{ id: string; edge: "start" | "end" } | null>(null);

  const duration = Math.max(
    1,
    ...clips.map((c) => c.end),
    ...transcript.map((s) => s.end)
  );

  const posToTime = (clientX: number) => {
    const r = track.current?.getBoundingClientRect();
    if (!r) return 0;
    return Math.max(0, Math.min(duration, ((clientX - r.left) / r.width) * duration));
  };

  const onHandleDown = (e: React.PointerEvent, id: string, edge: "start" | "end") => {
    e.stopPropagation();
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    onSelect(id);
    setDrag({ id, edge });
  };

  const onHandleMove = (e: React.PointerEvent) => {
    if (!drag) return;
    const clip = clips.find((c) => c._id === drag.id);
    if (!clip) return;
    const t = posToTime(e.clientX);
    if (drag.edge === "start") setRange(drag.id, Math.min(t, clip.end - 0.5), clip.end);
    else setRange(drag.id, clip.start, Math.max(t, clip.start + 0.5));
  };

  return (
    <div className="panel mb-8 rounded-2xl p-4">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-sm font-medium text-ink">Timeline</span>
        <span className="font-mono text-[11px] text-faint">{formatTime(duration)}</span>
      </div>
      <div ref={track} className="relative h-16 overflow-hidden rounded-xl bg-base">
        {transcript.length > 0 ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex h-full items-end gap-px px-1 pb-1">
            {transcript.map((s, i) => {
              const w = Math.max(0.4, ((s.end - s.start) / duration) * 100);
              return (
                <span key={s.id ?? i} className="block flex-none rounded-sm bg-line-strong/70" style={{ width: `${w}%`, height: "28%" }} />
              );
            })}
          </div>
        ) : null}
        {clips.map((c) => {
          const left = (c.start / duration) * 100;
          const width = Math.max(2, ((c.end - c.start) / duration) * 100);
          const selected = selectedClipId === c._id;
          return (
            <div
              key={c._id}
              onClick={() => onSelect(c._id)}
              title={`${c.title} — drag the edges to trim`}
              className={`absolute top-1 flex h-[52%] cursor-pointer items-center overflow-hidden rounded-md border text-left text-[11px] transition-colors ${
                selected ? "z-10 border-blue-bright bg-blue-bright/80 text-base" : "border-ember/50 bg-ember/30 text-ink hover:bg-ember/50"
              }`}
              style={{ left: `${left}%`, width: `${width}%` }}
            >
              <span className="pointer-events-none truncate px-2">{c.title}</span>
              {selected ? (
                <>
                  <span
                    role="slider"
                    aria-label={`Trim start of ${c.title}`}
                    aria-valuemin={0}
                    aria-valuemax={duration}
                    aria-valuenow={c.start}
                    onPointerDown={(e) => onHandleDown(e, c._id, "start")}
                    onPointerMove={onHandleMove}
                    onPointerUp={() => setDrag(null)}
                    onPointerCancel={() => setDrag(null)}
                    className="absolute inset-y-0 left-0 w-2 cursor-ew-resize bg-blue-bright/90 hover:bg-blue-bright"
                  />
                  <span
                    role="slider"
                    aria-label={`Trim end of ${c.title}`}
                    aria-valuemin={0}
                    aria-valuemax={duration}
                    aria-valuenow={c.end}
                    onPointerDown={(e) => onHandleDown(e, c._id, "end")}
                    onPointerMove={onHandleMove}
                    onPointerUp={() => setDrag(null)}
                    onPointerCancel={() => setDrag(null)}
                    className="absolute inset-y-0 right-0 w-2 cursor-ew-resize bg-blue-bright/90 hover:bg-blue-bright"
                  />
                </>
              ) : null}
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-muted">Select a clip, then drag its edges to trim. Times snap to 0.1s.</p>
    </div>
  );
}
