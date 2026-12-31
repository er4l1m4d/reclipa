import type { WordTiming } from "@/types";

function cleanWord(word: string): string {
  return word.replace(/^[ \t]+|[ \t]+$/g, "");
}

export function normalizeWords(payload: unknown): WordTiming[] {
  if (!payload || typeof payload !== "object") return [];
  const raw = (payload as { words?: unknown }).words;
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (w): w is { word: unknown; start: unknown; end: unknown } =>
        !!w && typeof w === "object" && "word" in w && "start" in w && "end" in w
    )
    .map((w) => ({
      word: cleanWord(String(w.word)),
      start: Number(w.start),
      end: Number(w.end),
    }))
    .filter((w) => w.word.length > 0 && Number.isFinite(w.start) && Number.isFinite(w.end));
}
