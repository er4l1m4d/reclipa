"use client";

import { useState, useCallback } from "react";
import { applySmartPadding } from "@/lib/apply-smart-padding";
import type { TranscriptSegment, WordTiming, Clip, Stage } from "@/types";

const VM_URL = process.env.NEXT_PUBLIC_VM_URL ?? "http://127.0.0.1:8000";

interface RenderExportOptions {
  videoFile: File | null;
  approvedClips: (Clip & { _id: string })[];
  transcript: TranscriptSegment[];
  words?: WordTiming[];
  setStage: (s: Stage) => void;
  setStatus: (s: string) => void;
  setErrorMessage: (s: string) => void;
}

interface RenderedClip {
  blob: Blob;
  title: string;
}

export function useRenderExport({ videoFile, approvedClips, transcript, words, setStage, setStatus, setErrorMessage }: RenderExportOptions) {
  const [exportFileName, setExportFileName] = useState("");
  const [renderProgress, setRenderProgress] = useState<{ current: number; total: number; title: string } | null>(null);
  const [renderedClips, setRenderedClips] = useState<RenderedClip[]>([]);

  const renderApprovedClips = useCallback(async () => {
    if (!videoFile || approvedClips.length === 0) return;
    setStage("rendering");
    setStatus("Rendering video clips…");
    setRenderProgress({ current: 0, total: approvedClips.length, title: "" });
    try {
      const padded = approvedClips.map((c) => applySmartPadding(c, transcript));

      const upload = new FormData();
      upload.append("file", videoFile);
      const upRes = await fetch(`${VM_URL}/upload`, { method: "POST", body: upload });
      if (!upRes.ok) throw new Error(`Upload failed (${upRes.status})`);
      const { path } = await upRes.json();

      const res = await fetch(`${VM_URL}/render`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source: path, clips: padded, words: words ?? [] }),
      });
      if (!res.ok) throw new Error(`Render failed (${res.status})`);
      const { job_id } = await res.json();

      let job: { status: string; current?: number; outputs?: { title: string; url: string }[]; error?: string };
      // eslint-disable-next-line no-constant-condition
      while (true) {
        job = await (await fetch(`${VM_URL}/jobs/${job_id}`)).json();
        if (job.status === "done" || job.status === "error") break;
        setRenderProgress({ current: job.current ?? 0, total: padded.length, title: "" });
        await new Promise((r) => setTimeout(r, 1000));
      }
      if (job.status === "error") throw new Error(job.error ?? "Render error");

      const results: RenderedClip[] = [];
      for (const out of job.outputs ?? []) {
        const blob = await (await fetch(`${VM_URL}${out.url}`)).blob();
        results.push({ blob, title: out.title });
      }
      setRenderedClips(results);
      setStage("render-complete");
      setStatus(`Rendered ${results.length} clip${results.length !== 1 ? "s" : ""}.`);
    } catch (err) {
      const m = err instanceof Error ? err.message : String(err);
      setStage("error");
      setStatus(`Render failed: ${m}`);
      setErrorMessage(m);
    }
  }, [videoFile, approvedClips, transcript, words, setStage, setStatus, setErrorMessage]);

  const reset = useCallback(() => {
    setExportFileName("");
    setRenderProgress(null);
    setRenderedClips([]);
  }, []);

  return {
    exportFileName, setExportFileName,
    renderProgress, renderedClips,
    renderApprovedClips,
    reset,
  };
}
