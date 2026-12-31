import type { Clip } from "@/types";

export function deduplicateClips(clips: Clip[]): Clip[] {
  const sorted = [...clips].sort((a, b) => b.composite_score - a.composite_score);
  const result: Clip[] = [];

  for (const clip of sorted) {
    const isDuplicate = result.some((existing) => {
      const overlapStart = Math.max(clip.start, existing.start);
      const overlapEnd = Math.min(clip.end, existing.end);
      const overlap = Math.max(0, overlapEnd - overlapStart);
      const totalSpan = Math.max(clip.end, existing.end) - Math.min(clip.start, existing.start);
      return totalSpan > 0 && overlap / totalSpan > 0.7;
    });

    if (!isDuplicate) {
      result.push(clip);
    }
  }

  return result;
}
