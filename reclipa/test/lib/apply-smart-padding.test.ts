import { describe, it, expect } from "vitest";
import { applySmartPadding } from "@/lib/apply-smart-padding";
import type { TranscriptSegment } from "@/types";

function seg(id: number, start: number, end: number, text: string): TranscriptSegment {
  return { id, start, end, text };
}

describe("applySmartPadding", () => {
  const segments = [
    seg(1, 0, 2, "hello"),
    seg(2, 3, 5, "world"),
    seg(3, 6, 8, "foo"),
    seg(4, 9, 11, "bar"),
  ];

  it("pads start by 1.5s and end by 1.0s, snapping to word boundaries", () => {
    const result = applySmartPadding({ start: 5, end: 8, title: "test" }, segments);
    // start: 5 - 1.5 = 3.5, nearest seg.end is 3 (dist 0.5) or 5 (dist 1.5) → snaps to 3
    // end: 8 + 1.0 = 9, nearest seg.end is 8 (dist 1) or 11 (dist 2) → snaps to 8
    expect(result.start).toBe(3);
    expect(result.end).toBe(8);
  });

  it("snaps to nearest word boundary", () => {
    const result = applySmartPadding({ start: 4, end: 7, title: "test" }, segments);
    expect(result.start).toBe(3);
    expect(result.end).toBe(8);
  });

  it("does not go below 0", () => {
    const result = applySmartPadding({ start: 0.5, end: 2, title: "test" }, segments);
    expect(result.start).toBe(0);
  });

  it("preserves title", () => {
    const result = applySmartPadding({ start: 5, end: 8, title: "my clip" }, segments);
    expect(result.title).toBe("my clip");
  });

  it("returns PaddedClip shape", () => {
    const result = applySmartPadding({ start: 5, end: 8, title: "t" }, segments);
    expect(result).toHaveProperty("start");
    expect(result).toHaveProperty("end");
    expect(result).toHaveProperty("title");
    expect(typeof result.start).toBe("number");
    expect(typeof result.end).toBe("number");
  });
});
