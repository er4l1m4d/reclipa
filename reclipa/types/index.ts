export type Stage = "idle" | "extracting" | "transcribing" | "analysing" | "ready" | "rendering" | "render-complete" | "error";

export interface TranscriptSegment {
  id: number;
  start: number;
  end: number;
  text: string;
}

export interface Clip {
  start: number;
  end: number;
  start_word?: number;
  end_word?: number;
  title: string;
  hook_score?: number;
  retain_score?: number;
  rule_score?: number;
  composite_score: number;
  reason: string;
}

export interface PaddedClip {
  start: number;
  end: number;
  title: string;
}

export interface WordTiming {
  word: string;
  start: number;
  end: number;
}
