/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useProfile } from "@/lib/use-profile";

describe("useProfile", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });

  it("persists agencyRules to localStorage after the debounce", () => {
    const { result } = renderHook(() => useProfile());
    act(() => {
      result.current.setAgencyRules("keep clips under 60s");
    });
    act(() => {
      vi.advanceTimersByTime(500);
    });
    const stored = JSON.parse(localStorage.getItem("clipmatic.profile.v1")!);
    expect(stored.agencyRules).toBe("keep clips under 60s");
  });

  it("loads a stored profile on mount", () => {
    localStorage.setItem(
      "clipmatic.profile.v1",
      JSON.stringify({ agencyRules: "rules", strategicAngle: "Educational Insight" })
    );
    const { result } = renderHook(() => useProfile());
    expect(result.current.agencyRules).toBe("rules");
    expect(result.current.strategicAngle).toBe("Educational Insight");
  });
});
