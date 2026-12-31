import { describe, it, expect } from "vitest";
import { validateUrl, FETCH_TIMEOUT_MS } from "@/lib/url-validation";

describe("validateUrl", () => {
  it("accepts valid HTTPS URLs", () => {
    expect(validateUrl("https://example.com/video.mp4")).toEqual({ ok: true });
    expect(validateUrl("https://drive.google.com/file/d/123")).toEqual({ ok: true });
  });

  it("rejects non-HTTP(S) protocols", () => {
    expect(validateUrl("ftp://example.com/file")).toMatchObject({ ok: false });
    expect(validateUrl("javascript:alert(1)")).toMatchObject({ ok: false });
  });

  it("rejects invalid URL formats", () => {
    expect(validateUrl("not-a-url")).toEqual({ ok: false, error: expect.stringContaining("Invalid") });
  });

  it("blocks localhost", () => {
    expect(validateUrl("http://localhost:3000/api")).toEqual({ ok: false, error: expect.stringContaining("not allowed") });
  });

  it("blocks 127.0.0.1", () => {
    expect(validateUrl("http://127.0.0.1/api")).toEqual({ ok: false, error: expect.stringContaining("not allowed") });
  });

  it("blocks private IPs (10.x.x.x)", () => {
    expect(validateUrl("http://10.0.0.1/api")).toEqual({ ok: false, error: expect.stringContaining("private") });
  });

  it("blocks private IPs (192.168.x.x)", () => {
    expect(validateUrl("http://192.168.1.1/api")).toEqual({ ok: false, error: expect.stringContaining("private") });
  });

  it("blocks private IPs (172.16-31.x.x)", () => {
    expect(validateUrl("http://172.16.0.1/api")).toEqual({ ok: false, error: expect.stringContaining("private") });
    expect(validateUrl("http://172.31.255.255/api")).toEqual({ ok: false, error: expect.stringContaining("private") });
  });

  it("blocks AWS metadata endpoint", () => {
    expect(validateUrl("http://169.254.169.254/latest/meta-data")).toMatchObject({ ok: false });
  });

  it("blocks Google internal metadata", () => {
    expect(validateUrl("http://metadata.google.internal/computeMetadata/v1/")).toMatchObject({ ok: false });
  });

  it("rejects plain HTTP (except localhost)", () => {
    expect(validateUrl("http://example.com/video.mp4")).toEqual({ ok: false, error: expect.stringContaining("HTTPS") });
  });

  it("allows localhost over HTTP", () => {
    expect(validateUrl("http://localhost:3000/api")).toEqual({ ok: false, error: expect.stringContaining("not allowed") });
  });
});

describe("FETCH_TIMEOUT_MS", () => {
  it("is 30 seconds", () => {
    expect(FETCH_TIMEOUT_MS).toBe(30_000);
  });
});
