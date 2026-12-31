import { describe, it, expect } from "vitest";
import { normalizeWords } from "@/lib/word-timings";

describe("normalizeWords", () => {
  it("trims leading space and keeps timings", () => {
    expect(
      normalizeWords({ words: [{ word: " hi", start: 0.1, end: 0.4 }] })
    ).toEqual([{ word: "hi", start: 0.1, end: 0.4 }]);
  });

  it("returns [] when words are missing", () => {
    expect(normalizeWords({ segments: [] })).toEqual([]);
    expect(normalizeWords(null)).toEqual([]);
  });

  it("drops malformed entries", () => {
    expect(
      normalizeWords({
        words: [
          { word: "ok", start: 1, end: 2 },
          { word: "bad", start: "x", end: 2 },
          { word: "", start: 3, end: 4 },
        ],
      })
    ).toEqual([{ word: "ok", start: 1, end: 2 }]);
  });
});
