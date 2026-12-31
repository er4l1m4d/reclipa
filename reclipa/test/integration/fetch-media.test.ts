/** @vitest-environment node */
import { describe, it, expect, beforeEach, vi, type Mock } from "vitest";
import { Readable } from "node:stream";

import { POST } from "@/app/api/fetch-media/route";

function page(text: string) {
  return { ok: true, status: 200, text: async () => text };
}
function stream() {
  return {
    ok: true,
    status: 200,
    headers: new Headers({ "content-type": "video/mp4" }),
    body: Readable.toWeb(new Readable({ read() { this.push(null); } })),
  };
}

function mediaRequest(url: string): Request {
  return new Request("http://localhost/api/fetch-media", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ url }),
  });
}

beforeEach(() => {
  global.fetch = vi.fn().mockImplementation(async (input: unknown) => {
    const u = String(input);
    // Page HTML fetch (Vimeo embed / TikTok page)
    if (u.includes("player.vimeo.com")) {
      return page('<html><video src="https://cv.vimeo.com/abc/manifest.mp4"></video>');
    }
    if (u.includes("tiktok.com")) {
      return page('<html>some html "playAddr":"https://tikcdn.com/clip.mp4"</html>');
    }
    // Media relay
    return stream();
  }) as unknown as typeof fetch;
});

describe("POST /api/fetch-media (platforms)", () => {
  it("extracts and relays a Vimeo video", async () => {
    const res = await POST(mediaRequest("https://vimeo.com/123456789"));
    expect(res.status).toBe(200);
    expect(res.headers.get("X-Filename")).toBe("vimeo-123456789.mp4");
  });

  it("extracts and relays a TikTok video", async () => {
    const res = await POST(mediaRequest("https://www.tiktok.com/@user/video/7767376582891390000"));
    expect(res.status).toBe(200);
    expect(res.headers.get("X-Filename")).toBe("tiktok-7767376582891390000.mp4");
    expect(global.fetch as Mock).toHaveBeenCalledTimes(2);
  });

  it("returns 500 when no playable mp4 is found on the page", async () => {
    (global.fetch as Mock).mockImplementation(async (input: unknown) => {
      const u = String(input);
      if (u.includes("vimeo.com") && !u.includes("player.vimeo.com")) {
        return page('<html><video src="https://example.com/no-mp4-here.m3u8"></video>');
      }
      if (u.includes("player.vimeo.com")) {
        return page('<html>no video element');
      }
      return stream();
    });
    const res = await POST(mediaRequest("https://vimeo.com/987654321"));
    expect(res.status).toBe(500);
    const body = await res.json();
    // userSafeError masks internal extraction errors for the client.
    expect(body.error).toBe("Failed to fetch media.");
  });

  it("still handles a direct media URL via the generic path", async () => {
    const res = await POST(mediaRequest("https://example.com/video/clip.mp4"));
    expect(res.status).toBe(200);
    // No Content-Disposition and no explicit name → derived from content-type.
    expect(res.headers.get("X-Filename")).toBe("video.mp4");
  });

  it("rejects an SSRF target before any fetch", async () => {
    const res = await POST(mediaRequest("http://localhost:3000/secret"));
    expect(res.status).toBe(400);
  });
});
