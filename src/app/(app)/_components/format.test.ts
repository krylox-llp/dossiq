import { describe, expect, it } from "vitest";
import { initials, percent, timeAgo, waitingFor } from "./format";

const now = new Date("2026-12-08T10:00:00Z");
const ago = (ms: number) => new Date(now.getTime() - ms);

describe("format", () => {
  it("formats relative times", () => {
    expect(timeAgo(ago(20_000), now)).toBe("just now");
    expect(timeAgo(ago(12 * 60_000), now)).toMatch(/12 min/);
    expect(timeAgo(ago(3 * 86_400_000), now)).toMatch(/3 days ago/);
  });

  it("formats waiting times", () => {
    expect(waitingFor(ago(30 * 60_000), now)).toBe("waiting under an hour");
    expect(waitingFor(ago(5 * 3_600_000), now)).toBe("waiting 5 h");
    expect(waitingFor(ago(26 * 3_600_000), now)).toBe("waiting 1 day");
  });

  it("formats percentages and initials", () => {
    expect(percent(null)).toBe("—");
    expect(percent(0.376)).toBe("38%");
    expect(initials("Priya Sharma")).toBe("PS");
    expect(initials("Cher")).toBe("C");
  });
});
