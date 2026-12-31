import { describe, it, expect } from "vitest";
import { userSafeError } from "@/lib/api-errors";

describe("userSafeError", () => {
  it("returns fallback for unknown errors", () => {
    expect(userSafeError(new Error("something random"))).toBe("An unexpected error occurred.");
  });

  it("returns custom fallback", () => {
    expect(userSafeError(new Error("xyz"), "Custom fallback")).toBe("Custom fallback");
  });

  it("masks connection errors", () => {
    expect(userSafeError(new Error("fetch failed"))).toContain("Unable to connect");
    expect(userSafeError(new Error("ECONNREFUSED"))).toContain("Unable to connect");
  });

  it("masks timeout errors", () => {
    expect(userSafeError(new Error("timeout"))).toContain("too long");
    expect(userSafeError(new Error("aborted"))).toContain("too long");
  });

  it("masks rate limit errors", () => {
    expect(userSafeError(new Error("429 too many requests"))).toContain("Rate limit");
    expect(userSafeError(new Error("rate limit exceeded"))).toContain("Rate limit");
  });

  it("masks auth errors", () => {
    expect(userSafeError(new Error("401 unauthorized"))).toContain("authentication");
    expect(userSafeError(new Error("403 forbidden"))).toContain("authentication");
    expect(userSafeError(new Error("API key invalid"))).toContain("authentication");
  });

  it("handles non-Error values", () => {
    expect(userSafeError("string error")).toBe("An unexpected error occurred.");
    expect(userSafeError(null)).toBe("An unexpected error occurred.");
    expect(userSafeError(undefined)).toBe("An unexpected error occurred.");
  });
});
