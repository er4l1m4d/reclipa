import type { TranscriptSegment } from "@/types";

export function filterHallucinatedSegments(segments: TranscriptSegment[]): TranscriptSegment[] {
  const result: TranscriptSegment[] = [];

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const text = seg.text.trim().toLowerCase();

    // Remove consecutive duplicates
    if (i > 0 && text === segments[i - 1].text.trim().toLowerCase()) {
      continue;
    }

    // Remove segments where same phrase appears 3+ times within 30s window
    let count = 0;
    for (let j = Math.max(0, i - 20); j <= i; j++) {
      if (segments[j].text.trim().toLowerCase() === text) {
        count++;
      }
    }
    if (count >= 3) {
      continue;
    }

    result.push(seg);
  }

  return result;
}
