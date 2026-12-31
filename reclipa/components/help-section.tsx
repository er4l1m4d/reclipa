"use client";

import {
  CheckCircle,
  DownloadSimple,
  SlidersHorizontal,
  Sparkle,
  Subtitles,
  UploadSimple,
} from "@phosphor-icons/react";

const steps = [
  {
    icon: UploadSimple,
    title: "Upload media",
    desc: "Drop a video or audio file onto the dropzone, or paste a URL from YouTube, Vimeo, Google Drive, TikTok, or any direct media link. Large files are compressed automatically, and FFmpeg.wasm handles audio extraction in your browser.",
  },
  {
    icon: Subtitles,
    title: "AI transcription",
    desc: "Groq Whisper transcribes your media. The transcript is filtered for accuracy and split into timed segments, ready for clip analysis.",
  },
  {
    icon: SlidersHorizontal,
    title: "Set rules and angle",
    desc: "Choose a strategic angle (Viral Pacing, Educational Insight, or Storytelling Focus) and paste any agency clipping rules. Both save to your account and sync everywhere. You get 5 free clip analyses per day.",
  },
  {
    icon: Sparkle,
    title: "Find clips",
    desc: "One click analyses the whole transcript in parallel. Every candidate moment gets a composite score for hook strength, retention, and your rules. Filter by score to surface the best.",
  },
  {
    icon: CheckCircle,
    title: "Review and approve",
    desc: "Browse the ranked clips and read why each one made the cut. Nudge start and end times with the J / L / I / O keys, then approve the keepers.",
  },
  {
    icon: DownloadSimple,
    title: "Export and render",
    desc: "Download SRT subtitles, FCPXML timelines, or EDLs for legacy editors. Uploaded a video file? Render the approved clips as MP4s right in your browser. Nothing is processed in the cloud.",
  },
];

export function HelpSection() {
  return (
    <div>
      <header className="anim-fade-up mb-10">
        <h1 className="text-4xl font-bold tracking-[-0.02em] text-ink md:text-5xl">How to use Reclipa</h1>
        <p className="mt-2 max-w-xl text-base text-muted">
          The full path through the workspace, from upload to export.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {steps.map((step, i) => {
          const Icon = step.icon;
          return (
            <section
              key={step.title}
              className="panel anim-fade-up rounded-2xl p-6 transition-colors duration-300 hover:border-line-strong"
              style={{ animationDelay: `${0.06 + i * 0.05}s` }}
            >
              <div className="mb-4 flex items-center gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-container text-blue-bright">
                  <Icon size={19} />
                </span>
                <h2 className="text-lg font-semibold text-ink">
                  <span className="mr-2 font-mono text-sm text-faint">{i + 1}</span>
                  {step.title}
                </h2>
              </div>
              <p className="text-sm leading-relaxed text-muted">{step.desc}</p>
            </section>
          );
        })}
      </div>
    </div>
  );
}
