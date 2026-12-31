"use client";

import { useRef, useState } from "react";
import {
  ArrowClockwise,
  ArrowRight,
  CircleNotch,
  DownloadSimple,
  LinkSimple,
  Subtitles,
  UploadSimple,
  Warning,
  WarningCircle,
} from "@phosphor-icons/react";
import { VIDEO_TYPES, AUDIO_TYPES } from "@/lib/constants";
import { formatTime } from "@/lib/format-time";
import { SectionHeader } from "@/components/section-header";
import type { TranscriptSegment } from "@/types";

const ACCEPTED_EXTENSIONS = [...VIDEO_TYPES, ...AUDIO_TYPES];

interface UploadSectionProps {
  processFile: (file: File) => void;
  mediaUrl: string;
  setMediaUrl: (v: string) => void;
  isFetchingUrl: boolean;
  fetchUrlError: string;
  fetchFromUrl: () => void;
  showSizeWarning: boolean;
  showCompressDialog: boolean;
  pendingBlob: Blob | null;
  isCompressing: boolean;
  compressProgress: string;
  compressAndTranscribe: () => void;
  skipCompression: () => void;
  setShowCompressDialog: (v: boolean) => void;
  setPendingFile: (v: null) => void;
  setPendingBlob: (v: null) => void;
  setStage: (v: "idle") => void;
  setStatus: (v: string) => void;
  errorMessage: string;
  setErrorMessage: (v: string) => void;
  status: string;
  stage: string;
  audioBlob: Blob | null;
  fileName: string;
  transcript: TranscriptSegment[];
  setActiveSection: (s: string) => void;
  setIsDragging: (v: boolean) => void;
  ffmpegAvailable?: boolean;
}

export function UploadSection({
  processFile, mediaUrl, setMediaUrl, isFetchingUrl, fetchUrlError, fetchFromUrl,
  showSizeWarning, showCompressDialog, pendingBlob, isCompressing, compressProgress,
  compressAndTranscribe, skipCompression, setShowCompressDialog, setPendingFile, setPendingBlob,
  setStage, setStatus, errorMessage, setErrorMessage, status, stage, audioBlob, fileName,
  transcript, setActiveSection, setIsDragging, ffmpegAvailable,
}: UploadSectionProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(false);
    setIsDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) processFile(f);
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(true);
    setIsDragging(true);
  };

  const onDragLeave = () => {
    setIsDraggingOver(false);
    setIsDragging(false);
  };

  const onFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) processFile(f);
  };

  return (
    <div>
      <header className="anim-fade-up mb-10">
        <p className="mb-2 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-blue-bright">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-blue-bright" />
          01 · Source
        </p>
        <h1 className="text-4xl font-semibold leading-[1.05] tracking-tight text-ink sm:text-5xl">
          Long video in.<br />Short clips out.
        </h1>
        <p className="mt-4 max-w-md text-base text-muted">
          Open a recording, pick the moments, and send the cuts to your editor.
        </p>
      </header>

      {/* Dropzone */}
      <div
        role="button"
        tabIndex={0}
        aria-label="Upload a video or audio file"
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") inputRef.current?.click(); }}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onClick={() => inputRef.current?.click()}
        className={`dropzone anim-fade-up flex min-h-[380px] cursor-pointer flex-col items-center justify-center rounded-2xl p-10 text-center md:min-h-[420px] md:p-16 ${isDraggingOver ? "dragging" : ""}`}
        style={{ animationDelay: "0.08s" }}
      >
        <span
          className={`mb-6 flex h-20 w-20 items-center justify-center rounded-full border transition-all duration-300 ${
            isDraggingOver
              ? "scale-110 border-blue-bright/40 bg-blue-bright/10 text-blue-bright"
              : "border-line bg-container/50 text-muted"
          }`}
        >
          <UploadSimple size={32} weight={isDraggingOver ? "fill" : "regular"} />
        </span>
        <h2 className="text-2xl font-semibold tracking-[-0.01em] text-ink">
          {isDraggingOver ? "Release to upload" : "Drop your video here"}
        </h2>
        <p className="mt-2 text-sm text-muted">
          or <span className="font-medium text-blue-soft underline decoration-blue/40 underline-offset-4">click to browse</span>
        </p>
        <p className="mt-3 font-mono text-[11px] tracking-wide text-faint">
          .mp4 · .mov · .mkv · .webm · .avi · .mp3 · .wav
        </p>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_EXTENSIONS.join(",")}
          onChange={onFileSelect}
          className="hidden"
          aria-hidden="true"
          tabIndex={-1}
        />
      </div>

      {/* Engine status */}
      <p className="anim-fade-up mt-4 flex items-center gap-2 font-mono text-[11px] text-faint" style={{ animationDelay: "0.14s" }}>
        <span className={`inline-block h-1.5 w-1.5 rounded-full ${ffmpegAvailable ? "bg-blue-bright" : "bg-faint"}`} />
        Audio engine: {ffmpegAvailable ? "FFmpeg" : "Web Audio"}
      </p>

      {/* URL import */}
      <section className="panel anim-fade-up mt-6 rounded-2xl p-6" style={{ animationDelay: "0.2s" }}>
        <div className="mb-4 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-container text-blue-bright">
            <LinkSimple size={18} />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-ink">Import from URL</h3>
            <p className="text-xs text-muted">YouTube, Drive, Vimeo, TikTok, or any direct link</p>
          </div>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <label htmlFor="media-url" className="sr-only">Media URL</label>
          <input
            id="media-url"
            type="url"
            placeholder="Paste a video or audio link"
            value={mediaUrl}
            onChange={(e) => setMediaUrl(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") fetchFromUrl(); }}
            className="flex-1 rounded-xl border border-line bg-base/70 px-4 py-3 text-sm text-ink outline-none transition-colors placeholder:text-faint focus:border-blue-bright/50"
            disabled={isFetchingUrl}
          />
          <button
            onClick={fetchFromUrl}
            disabled={!mediaUrl.trim() || isFetchingUrl}
            className="flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-bright px-5 py-3 text-sm font-semibold text-base transition-all duration-200 hover:bg-blue-soft active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-30"
          >
            {isFetchingUrl ? (
              <CircleNotch size={16} className="animate-spin" />
            ) : (
              <DownloadSimple size={16} weight="bold" />
            )}
            Import
          </button>
        </div>
        {fetchUrlError && (
          <p className="mt-3 flex items-center gap-1.5 text-xs text-danger">
            <WarningCircle size={14} />
            {fetchUrlError}
          </p>
        )}
      </section>

      {/* Size warning */}
      {showSizeWarning && (
        <div className="panel anim-fade-up mt-6 flex items-center gap-3 rounded-2xl p-4" role="status">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-container text-body">
            <Warning size={16} />
          </span>
          <p className="text-sm text-body">Large file detected. Very big files can exhaust browser memory on some devices.</p>
        </div>
      )}

      {/* Compression dialog */}
      {showCompressDialog && pendingBlob && (
        <div className="panel anim-scale-in relative mt-6 overflow-hidden rounded-2xl p-6">
          {isCompressing && (
            <div className="mb-5">
              <div className="mb-1.5 flex justify-between font-mono text-[11px] text-muted">
                <span>Compressing</span>
                <span>{compressProgress}</span>
              </div>
              <div className="progress-bar">
                <div className="progress-bar-fill indeterminate" />
              </div>
            </div>
          )}
          <div className="flex items-start gap-4">
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${isCompressing ? "bg-blue/10 text-blue-bright" : "bg-container text-body"}`}>
              <CircleNotch size={20} className={isCompressing ? "animate-spin" : ""} />
            </span>
            <div className="flex-1">
              <h3 className="mb-1 text-base font-semibold text-ink">
                {isCompressing ? "Compressing audio" : "Audio exceeds the server limit"}
              </h3>
              {!isCompressing && (
                <>
                  <p className="mb-4 text-sm text-muted">
                    This file is <span className="font-mono font-medium text-body">{(pendingBlob.size / 1024 / 1024).toFixed(1)} MB</span>.
                    The server accepts 4 MB. Compress it to 16 kHz mono WAV to continue.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <button
                      onClick={compressAndTranscribe}
                      className="flex cursor-pointer items-center gap-2 rounded-xl bg-blue-bright px-5 py-2.5 text-sm font-semibold text-base transition-all duration-200 hover:bg-blue-soft active:scale-[0.98]"
                    >
                      Compress and transcribe
                    </button>
                    <button
                      onClick={skipCompression}
                      className="cursor-pointer rounded-xl border border-line px-5 py-2.5 text-sm font-medium text-body transition-colors hover:border-line-strong hover:text-ink"
                    >
                      Try anyway
                    </button>
                    <button
                      onClick={() => { setShowCompressDialog(false); setPendingFile(null); setPendingBlob(null); setStage("idle"); setStatus("idle"); }}
                      className="cursor-pointer rounded-xl px-4 py-2.5 text-sm font-medium text-muted transition-colors hover:text-ink"
                    >
                      Cancel
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Error */}
      {errorMessage && (
        <div className="panel anim-fade-up mt-6 rounded-2xl border-danger/30 p-5" role="alert">
          <div className="flex items-start gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-danger/10 text-danger">
              <WarningCircle size={16} />
            </span>
            <div className="flex-1">
              <p className="text-sm font-medium text-ink">{errorMessage}</p>
              <button
                onClick={() => { setErrorMessage(""); setStage("idle"); setStatus("idle"); }}
                className="mt-2 inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-blue-soft transition-colors hover:text-blue-bright"
              >
                <ArrowClockwise size={13} />
                Try again
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Status */}
      {status !== "idle" && !errorMessage && (
        <div className="panel anim-fade-up mt-6 rounded-2xl p-5" role="status">
          <div className="flex items-center gap-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue/10 text-blue-bright">
              <CircleNotch size={18} className="animate-spin" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium capitalize text-ink">
                {stage === "extracting" ? "Extracting audio" : stage === "transcribing" ? "Transcribing" : stage === "analysing" ? "Analysing" : "Processing"}
              </p>
              <p className="mt-0.5 truncate text-xs text-muted">{status}</p>
            </div>
            <div className="hidden w-28 sm:block">
              <div className="progress-bar">
                <div className="progress-bar-fill indeterminate" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Audio ready */}
      {audioBlob && !showCompressDialog && (
        <div className="panel anim-fade-up mt-6 flex items-center gap-3 rounded-2xl p-5" style={{ animationDelay: "0.1s" }}>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue/10 text-blue-bright">
            <Subtitles size={18} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-ink">{fileName}</p>
            <p className="text-xs text-muted">{(audioBlob.size / 1024).toFixed(1)} KB · ready for transcription</p>
          </div>
          {stage === "ready" && transcript.length > 0 && (
            <button
              onClick={() => setActiveSection("clips")}
              className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-blue-bright px-4 py-2 text-xs font-semibold text-base transition-all duration-200 hover:bg-blue-soft active:scale-[0.98]"
            >
              Find clips
              <ArrowRight size={13} weight="bold" />
            </button>
          )}
        </div>
      )}

      {/* Transcript */}
      {transcript.length > 0 && (
        <div className="panel anim-fade-up mt-6 overflow-hidden rounded-2xl">
          <div className="flex items-center justify-between px-5 pb-3 pt-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Subtitles size={16} className="text-blue-bright" />
              Transcript
              <span className="font-normal text-muted">({transcript.length} segments)</span>
            </h2>
            <button
              onClick={() => setActiveSection("clips")}
              className="group flex cursor-pointer items-center gap-1 text-xs font-medium text-blue-soft transition-colors hover:text-blue-bright"
            >
              Review clips
              <ArrowRight size={13} weight="bold" className="transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
          <div className="max-h-56 overflow-y-auto px-5 pb-5">
            <div className="rounded-xl border border-line bg-base/60 p-4">
              {transcript.map((seg) => (
                <p key={seg.id} className="rounded px-1 py-0.5 font-mono text-xs leading-relaxed text-muted transition-colors hover:text-body">
                  <span className="mr-2 text-faint">[{formatTime(seg.start)}]</span>
                  {seg.text}
                </p>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
