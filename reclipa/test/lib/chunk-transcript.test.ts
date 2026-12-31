import { describe, it, expect } from "vitest";
import { chunkTranscript } from "@/lib/chunk-transcript";
import type { TranscriptSegment } from "@/types";

function seg(id: number, start: number, end: number, text: string): TranscriptSegment {
  return { id, start, end, text };
}

describe("chunkTranscript", () => {
  it("returns empty array for empty input", () => {
    expect(chunkTranscript([])).toEqual([]);
  });

  it("creates a single chunk for short transcripts", () => {
    const input = [seg(1, 0, 2, "hello world")];
    const result = chunkTranscript(input);
    expect(result).toHaveLength(1);
    expect(result[0].segments).toHaveLength(1);
    expect(result[0].text).toBe("hello world");
  });

  it("splits long transcripts into multiple chunks", () => {
    const segments = Array.from({ length: 200 }, (_, i) =>
      seg(i, i * 3, i * 3 + 2, "word ".repeat(50))
    );
    const result = chunkTranscript(segments, 3000, 120);
    expect(result.length).toBeGreaterThan(1);
  });

  it("includes correct time boundaries per chunk", () => {
    const input = [
      seg(1, 0, 5, "first"),
      seg(2, 5, 10, "second"),
      seg(3, 10, 15, "third"),
    ];
    const result = chunkTranscript(input, 3000, 0);
    expect(result[0].startTime).toBe(0);
    expect(result[0].endTime).toBe(15);
  });

  it("joins segment text with spaces", () => {
    const input = [seg(1, 0, 1, "hello"), seg(2, 1, 2, "world")];
    const result = chunkTranscript(input, 3000, 0);
    expect(result[0].text).toBe("hello world");
  });
});
