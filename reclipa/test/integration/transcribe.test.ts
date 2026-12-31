/** @vitest-environment node */
import { describe, it, expect, beforeEach, vi, type Mock } from "vitest";

vi.mock("@/lib/env", () => ({
  getGroqApiKey: () => "test-groq-key",
}));

import { POST } from "@/app/api/transcribe/route";

function makeRequest(): Request {
  const formData = new FormData();
  formData.append("file", new File(["dummy-audio"], "audio.wav", { type: "audio/wav" }));
  return new Request("http://localhost/api/transcribe", { method: "POST", body: formData });
}

const SEGMENTS = [{ start: 0, end: 1, text: "hello", speaker: "A" }];
const WORDS = [{ word: " hello", start: 0, end: 0.4 }];

beforeEach(() => {
  global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => ({ segments: SEGMENTS, words: WORDS }),
  }) as unknown as typeof fetch;
});

describe("POST /api/transcribe", () => {
  it("returns segments and normalized word timings", async () => {
    const res = await POST(makeRequest());
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.segments).toEqual(SEGMENTS);
    expect(body.words).toEqual([{ word: "hello", start: 0, end: 0.4 }]);
    expect(global.fetch as Mock).toHaveBeenCalledTimes(1);
  });

  it("asks Groq for word-level timestamps", async () => {
    await POST(makeRequest());
    const init = (global.fetch as Mock).mock.calls[0][1] as RequestInit;
    const body = init.body as FormData;
    expect(body.get("timestamp_granularities[]")).toBe("word");
  });

  it("returns an empty words array when Groq sends none", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ segments: SEGMENTS }),
    }) as unknown as typeof fetch;
    const res = await POST(makeRequest());
    const body = await res.json();
    expect(body.words).toEqual([]);
  });
});
