import type { TranscriptSegment, PaddedClip } from "@/types";

export function applySmartPadding(
  clip: { start: number; end: number; title: string },
  segments: TranscriptSegment[]
): PaddedClip {
  let start = clip.start - 1.5;
  const end = clip.end + 1.0;

  if (start < 0) start = 0;

  // Snap to nearest word boundary
  let bestStartDist = Infinity;
  let bestStart = start;
  let bestEndDist = Infinity;
  let bestEnd = end;

  for (const seg of segments) {
    const startDist = Math.abs(seg.start - start);
    if (startDist < bestStartDist) {
      bestStartDist = startDist;
      bestStart = seg.start;
    }

    const endDist = Math.abs(seg.end - end);
    if (endDist < bestEndDist) {
      bestEndDist = endDist;
      bestEnd = seg.end;
    }
  }

  return { start: bestStart, end: bestEnd, title: clip.title };
}
