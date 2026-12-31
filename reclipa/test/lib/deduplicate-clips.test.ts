import { describe, it, expect } from "vitest";
import { deduplicateClips } from "@/lib/deduplicate-clips";
import type { Clip } from "@/types";

function clip(start: number, end: number, score: number, title = "clip"): Clip {
  return { start, end, composite_score: score, title, hook_score: 8, retain_score: 7, rule_score: 6, reason: "test" };
}

describe("deduplicateClips", () => {
  it("keeps non-overlapping clips", () => {
    const input = [clip(0, 10, 8), clip(20, 30, 7), clip(40, 50, 6)];
    const result = deduplicateClips(input);
    expect(result).toHaveLength(3);
  });

  it("removes clips with >70% temporal overlap", () => {
    const input = [clip(0, 10, 9), clip(1, 9, 8)];
    const result = deduplicateClips(input);
    expect(result).toHaveLength(1);
    expect(result[0].composite_score).toBe(9);
  });

  it("keeps clips with <70% overlap", () => {
    const input = [clip(0, 10, 8), clip(5, 20, 7)];
    const result = deduplicateClips(input);
    expect(result).toHaveLength(2);
  });

  it("sorts by score and keeps highest-scoring clip", () => {
    const input = [clip(0, 10, 5), clip(0, 10, 9), clip(0, 10, 7)];
    const result = deduplicateClips(input);
    expect(result).toHaveLength(1);
    expect(result[0].composite_score).toBe(9);
  });

  it("returns empty array for empty input", () => {
    expect(deduplicateClips([])).toEqual([]);
  });
});
