import type { TranscriptSegment } from "@/types";

export interface TranscriptChunk {
  startTime: number;
  endTime: number;
  text: string;
  segments: TranscriptSegment[];
}

export function chunkTranscript(
  segments: TranscriptSegment[],
  targetTokens: number = 3000,
  overlapSeconds: number = 120
): TranscriptChunk[] {
  if (segments.length === 0) return [];

  const chunks: TranscriptChunk[] = [];
  let i = 0;

  while (i < segments.length) {
    let tokenCount = 0;
    const startIdx = i;
    let endIdx = i;

    while (endIdx < segments.length) {
      const seg = segments[endIdx];
      const segTokens = Math.ceil(seg.text.length / 4);
      if (tokenCount + segTokens > targetTokens && endIdx > startIdx) break;
      tokenCount += segTokens;
      endIdx++;
    }

    const chunkSegments = segments.slice(startIdx, endIdx);
    const startTime = chunkSegments[0].start;
    const endTime = chunkSegments[chunkSegments.length - 1].end;

    chunks.push({
      startTime,
      endTime,
      text: chunkSegments.map((s) => s.text).join(" "),
      segments: chunkSegments,
    });

    if (endIdx >= segments.length) break;

    // Look back up to 5 segments for a speaker change or pause > 1.5s
    let overlapStart = endIdx;
    for (let lookback = 1; lookback <= 5 && endIdx - lookback > startIdx; lookback++) {
      const prev = segments[endIdx - lookback];
      const curr = segments[endIdx - lookback + 1];
      if (curr.start - prev.end > 1.5) {
        overlapStart = endIdx - lookback + 1;
        break;
      }
    }

    // Start next chunk overlapSeconds before this chunk ended
    const overlapTime = endTime - overlapSeconds;
    i = overlapStart;
    while (i < endIdx && segments[i].start < overlapTime) {
      i++;
    }
  }

  return chunks;
}
