"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, Repeat, SpeakerHigh, SpeakerSlash } from "@phosphor-icons/react";
import { formatTimePrecise } from "@/lib/format-time";
import type { Clip, TranscriptSegment } from "@/types";

const RATIOS = { "9:16": 9 / 16, "1:1": 1, "16:9": 16 / 9 } as const;
type Ratio = keyof typeof RATIOS;

interface ClipPreviewProps {
  videoFile: File | null;
  clip: (Clip & { _id: string }) | null;
  transcript: TranscriptSegment[];
}

export function ClipPreview({ videoFile, clip, transcript }: ClipPreviewProps) {
  const video = useRef<HTMLVideoElement>(null);
  const [ratio, setRatio] = useState<Ratio>("9:16");
  const [frameX, setFrameX] = useState(50);
  const [captions, setCaptions] = useState(true);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [loop, setLoop] = useState(true);

  const url = useMemo(() => (videoFile ? URL.createObjectURL(videoFile) : null), [videoFile]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  useEffect(() => {
    const v = video.current;
    if (v && clip) {
      v.currentTime = clip.start;
      setTime(clip.start);
    }
  }, [clip, url]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const tick = () => {
      const v = video.current;
      if (v) {
        if (loop && clip && v.currentTime >= clip.end) v.currentTime = clip.start;
        setTime(v.currentTime);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, loop, clip]);

  if (!url || !clip) return null;

  const toggle = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {}); else v.pause();
  };

  const segment = transcript.find((s) => time >= s.start && time < s.end);
  const words = segment ? segment.text.split(" ") : [];
  const active = segment
    ? Math.min(words.length - 1, Math.floor(((time - segment.start) / Math.max(0.01, segment.end - segment.start)) * words.length))
    : 0;

  return (
    <section className="panel mb-6 rounded-2xl p-4" aria-label="Clip preview">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="seg" aria-label="Aspect ratio">
          {(Object.keys(RATIOS) as Ratio[]).map((r) => (
            <button key={r} aria-pressed={ratio === r} onClick={() => setRatio(r)}>{r}</button>
          ))}
        </div>
        {ratio !== "16:9" ? (
          <label className="flex items-center gap-2 text-xs text-muted">
            Framing
            <input type="range" min={0} max={100} value={frameX} onChange={(e) => setFrameX(Number(e.target.value))} className="w-28" />
          </label>
        ) : null}
        <label className="flex items-center gap-2 text-xs text-muted">
          <input type="checkbox" className="accent-blue-bright" checked={captions} onChange={(e) => setCaptions(e.target.checked)} />
          Captions
        </label>
      </div>

      <div className="relative mx-auto w-full max-w-[340px] overflow-hidden rounded-xl bg-black" style={{ aspectRatio: `${RATIOS[ratio]}` }}>
        <video
          ref={video}
          src={url}
          playsInline
          muted={muted}
          preload="metadata"
          className="size-full cursor-pointer object-cover"
          style={{ objectPosition: `${frameX}% center` }}
          onClick={toggle}
          onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
        />
        {captions && words.length > 0 ? (
          <p
            className="pointer-events-none absolute inset-x-[5%] bottom-[12%] text-center font-bold uppercase leading-tight text-white"
            style={{ fontSize: "clamp(14px, 4.2cqw, 30px)", containerType: "inline-size", textShadow: "0 0 3px #000, 2px 2px 0 #000, -2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000" }}
          >
            {words.map((w, i) => (
              <span key={i} className={i === active ? "text-[#ffd700]" : ""}>{w} </span>
            ))}
          </p>
        ) : null}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] tabular-nums text-muted">
          {formatTimePrecise(time)} / {formatTimePrecise(clip.end)}
        </span>
        <div className="flex items-center gap-1">
          <button className="icon-btn" onClick={toggle} aria-label={playing ? "Pause" : "Play"}>
            {playing ? <Pause size={18} weight="fill" /> : <Play size={18} weight="fill" />}
          </button>
          <button className={`icon-btn ${loop ? "bg-hover text-blue-bright" : ""}`} aria-label="Loop clip" aria-pressed={loop} onClick={() => setLoop(!loop)}>
            <Repeat size={16} />
          </button>
          <button className="icon-btn" aria-label={muted ? "Unmute" : "Mute"} onClick={() => setMuted(!muted)}>
            {muted ? <SpeakerSlash size={16} /> : <SpeakerHigh size={16} />}
          </button>
        </div>
      </div>
    </section>
  );
}
