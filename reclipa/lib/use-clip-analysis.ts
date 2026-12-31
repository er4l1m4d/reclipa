"use client";

import { useState, useCallback } from "react";
import { chunkTranscript } from "@/lib/chunk-transcript";
import { deduplicateClips } from "@/lib/deduplicate-clips";
import type { TranscriptSegment, Clip, Stage } from "@/types";

const MAX_CONCURRENT = 3;
const MAX_RETRIES = 2;

let clipIdCounter = 0;
function nextClipId(): string { return `clip-${++clipIdCounter}`; }

interface ClipAnalysisOptions {
  transcript: TranscriptSegment[];
  agencyRules: string;
  strategicAngle: string;
  setStage: (s: Stage) => void;
  setStatus: (s: string) => void;
  setErrorMessage: (s: string) => void;
}

// Grades a single transcript chunk, retrying 429s with backoff. Throws on any
// other non-ok status so the caller can decide whether to skip the chunk.
async function gradeChunk(text: string, agencyRules: string, strategicAngle: string): Promise<Clip[]> {
  let attempt = 0;
  while (true) {
    const res = await fetch("/api/grade-clips", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chunkText: text, agencyRules, strategicAngle }),
    });

    if (res.ok) {
      const d = await res.json();
      return Array.isArray(d.clips) ? d.clips : [];
    }

    if (res.status === 429 && attempt < MAX_RETRIES) {
      await new Promise((r) => setTimeout(r, 2000 * 2 ** attempt));
      attempt++;
      continue;
    }

    const d = await res.json().catch(() => null);
    throw new Error(d?.error || res.statusText);
  }
}

export function useClipAnalysis({ transcript, agencyRules, strategicAngle, setStage, setStatus, setErrorMessage }: ClipAnalysisOptions) {
  const [clips, setClips] = useState<(Clip & { _id: string })[]>([]);
  const [approvedClips, setApprovedClips] = useState<(Clip & { _id: string })[]>([]);
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);

  const adjustClip = useCallback((id: string, field: "start" | "end", delta: number) => {
    const updater = (prev: (Clip & { _id: string })[]) =>
      prev.map((c) => {
        if (c._id !== id) return c;
        const v = Math.max(0, +(c[field] + delta).toFixed(1));
        return field === "start" ? { ...c, start: v } : { ...c, end: v };
      });
    setClips(updater);
    setApprovedClips(updater);
  }, []);

  const setClipRange = useCallback((id: string, start: number, end: number) => {
    const s = Math.max(0, +start.toFixed(1));
    const e = Math.max(s + 0.5, +end.toFixed(1));
    const updater = (prev: (Clip & { _id: string })[]) =>
      prev.map((c) => (c._id === id ? { ...c, start: s, end: e } : c));
    setClips(updater);
    setApprovedClips(updater);
  }, []);

  const approveClip = useCallback((id: string) => {
    setClips((prev) => {
      const clip = prev.find((c) => c._id === id);
      if (clip) setApprovedClips((a) => [...a, clip]);
      return prev.filter((c) => c._id !== id);
    });
    setSelectedClipId((prev) => (prev === id ? null : prev));
  }, []);

  const deleteClip = useCallback((id: string) => {
    setClips((prev) => prev.filter((c) => c._id !== id));
    setSelectedClipId((prev) => (prev === id ? null : prev));
  }, []);

  const findClips = useCallback(async () => {
    if (transcript.length === 0) return;
    setStage("analysing"); setErrorMessage("");
    const chunks = chunkTranscript(transcript);
    setStatus(`Analysing ${chunks.length} chunks…`);

    // Bounded concurrency: never fire more than MAX_CONCURRENT requests at once.
    // Each chunk position is tracked by index so the output order matches the
    // input order; a rejected chunk is logged and skipped rather than aborting
    // the whole batch.
    const allResults: (Clip[] | Error)[] = [];
    const pool = new Set<Promise<void>>();

    const runOne = (idx: number, text: string) => {
      const p = gradeChunk(text, agencyRules, strategicAngle)
        .then((clips) => {
          allResults[idx] = clips;
        })
        .catch((err) => {
          const m = err instanceof Error ? err.message : String(err);
          allResults[idx] = err;
          setStatus(`Skipped a chunk (${m})`);
        })
        .finally(() => {
          pool.delete(p);
        });
      pool.add(p);
      return p;
    };

    for (let idx = 0; idx < chunks.length; idx++) {
      if (pool.size >= MAX_CONCURRENT) {
        await Promise.race(pool);
      }
      runOne(idx, chunks[idx].text);
    }
    await Promise.all(pool);

    const allClips: Clip[] = [];
    for (const r of allResults) {
      if (r instanceof Error) continue;
      allClips.push(...r);
    }
    const deduped = deduplicateClips(allClips).map((c) => ({ ...c, _id: nextClipId() }));
    setClips(deduped);
    setStage("ready");
    setStatus(`Found ${deduped.length} clip${deduped.length !== 1 ? "s" : ""}.`);
  }, [transcript, agencyRules, strategicAngle, setStage, setStatus, setErrorMessage]);

  const reset = useCallback(() => {
    setClips([]);
    setApprovedClips([]);
    setSelectedClipId(null);
    clipIdCounter = 0;
  }, []);

  return {
    clips, approvedClips, selectedClipId,
    setSelectedClipId,
    findClips, adjustClip, setClipRange, approveClip, deleteClip,
    reset,
  };
}
