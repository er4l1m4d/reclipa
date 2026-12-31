/** @vitest-environment jsdom */
import { describe, it, expect, vi, beforeEach, type Mock } from "vitest";
import { renderHook, act } from "@testing-library/react";

vi.mock("@/lib/apply-smart-padding", () => ({ applySmartPadding: (c: { start: number; end: number; title: string }) => c }));

import { useRenderExport } from "@/lib/use-render-export";
import type { Clip, TranscriptSegment } from "@/types";

function noop(): void {}
const baseApproved: (Clip & { _id: string })[] = [
  { _id: "c1", start: 1, end: 5, title: "hook", composite_score: 9, reason: "" },
];
const transcript: TranscriptSegment[] = [];

function mockFetchForJob() {
  return vi.fn(async (input: unknown) => {
    const url = String(input);
    if (url.endsWith("/upload")) return { ok: true, json: async () => ({ path: "/media/x.mp4" }) };
    if (url.endsWith("/render")) return { ok: true, json: async () => ({ job_id: "j1" }) };
    if (url.includes("/jobs/")) return { ok: true, json: async () => ({ status: "done", outputs: [{ title: "hook", url: "/files/j1/01_hook.mp4" }] }) };
    return { ok: true, blob: async () => new Blob(["clip"], { type: "video/mp4" }) };
  });
}

describe("useRenderExport (VM render)", () => {
  beforeEach(() => { global.fetch = mockFetchForJob() as unknown as typeof fetch; });

  it("does not render when videoFile is null", async () => {
    const { result } = renderHook(() =>
      useRenderExport({ videoFile: null, approvedClips: baseApproved, transcript, setStage: noop, setStatus: noop, setErrorMessage: noop })
    );
    await act(async () => { await result.current.renderApprovedClips(); });
    expect(global.fetch as Mock).not.toHaveBeenCalled();
    expect(result.current.renderedClips).toEqual([]);
  });

  it("does not render when there are no approved clips", async () => {
    const { result } = renderHook(() =>
      useRenderExport({ videoFile: new File(["video"], "src.mp4", { type: "video/mp4" }), approvedClips: [], transcript, setStage: noop, setStatus: noop, setErrorMessage: noop })
    );
    await act(async () => { await result.current.renderApprovedClips(); });
    expect(global.fetch as Mock).not.toHaveBeenCalled();
  });

  it("uploads the source, posts the job, and stores the returned clips", async () => {
    const { result } = renderHook(() =>
      useRenderExport({ videoFile: new File(["video"], "src.mp4", { type: "video/mp4" }), approvedClips: baseApproved, transcript, words: [], setStage: noop, setStatus: noop, setErrorMessage: noop })
    );
    await act(async () => { await result.current.renderApprovedClips(); });
    const urls = (global.fetch as Mock).mock.calls.map((c) => String(c[0]));
    expect(urls.some((u) => u.endsWith("/upload"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/render"))).toBe(true);
    expect(result.current.renderedClips).toHaveLength(1);
  });
});
