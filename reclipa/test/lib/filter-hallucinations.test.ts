import { describe, it, expect } from "vitest";
import { filterHallucinatedSegments } from "@/lib/filter-hallucinations";
import type { TranscriptSegment } from "@/types";

function seg(id: number, start: number, end: number, text: string): TranscriptSegment {
  return { id, start, end, text };
}

describe("filterHallucinatedSegments", () => {
  it("removes consecutive duplicate segments", () => {
    const input = [
      seg(1, 0, 2, "hello world"),
      seg(2, 2, 4, "hello world"),
      seg(3, 4, 6, "different text"),
    ];
    const result = filterHallucinatedSegments(input);
    expect(result).toHaveLength(2);
    expect(result[0].id).toBe(1);
    expect(result[1].id).toBe(3);
  });

  it("removes segments repeated 3+ times within index window", () => {
    const input = [
      seg(1, 0, 2, "subscribe now"),
      seg(2, 3, 5, "other text"),
      seg(3, 6, 8, "subscribe now"),
      seg(4, 9, 11, "subscribe now"),
    ];
    const result = filterHallucinatedSegments(input);
    // Index 0: passes (first occurrence)
    // Index 1: passes (different text)
    // Index 2: passes (count=2 within window 0..2, < 3)
    // Index 3: removed (consecutive duplicate of index 2)
    expect(result).toHaveLength(3);
    expect(result.map((s) => s.text)).toEqual(["subscribe now", "other text", "subscribe now"]);
  });

  it("removes consecutive duplicates even if far apart in time", () => {
    // Consecutive duplicate check runs first and catches all repeated adjacent text
    const input = [
      seg(1, 0, 2, "hello"),
      seg(2, 100, 102, "hello"),
      seg(3, 200, 202, "hello"),
    ];
    const result = filterHallucinatedSegments(input);
    // Index 0: passes
    // Index 1: removed (consecutive duplicate of index 0)
    // Index 2: removed (consecutive duplicate of index 1)
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe(1);
  });

  it("returns empty array for empty input", () => {
    expect(filterHallucinatedSegments([])).toEqual([]);
  });

  it("preserves order and ids", () => {
    const input = [seg(5, 0, 1, "a"), seg(3, 1, 2, "b"), seg(7, 2, 3, "c")];
    const result = filterHallucinatedSegments(input);
    expect(result.map((s) => s.id)).toEqual([5, 3, 7]);
  });
});
