import { describe, expect, it } from "vitest";
import { safeRedirectPath } from "./safeRedirectPath";

describe("safeRedirectPath", () => {
  it.each([
    ["/", "/"],
    ["/dossiers/123", "/dossiers/123"],
    ["/dossiers?tab=library#top", "/dossiers?tab=library#top"],
  ])("keeps the same-site path %s", (input, expected) => {
    expect(safeRedirectPath(input)).toBe(expected);
  });

  it.each([
    ["missing", undefined],
    ["empty", ""],
    ["absolute URL", "https://evil.example/"],
    ["protocol-relative", "//evil.example"],
    ["backslash", "/\\evil.example"],
    ["encoded backslash", "/%5Cevil.example"],
    ["encoded double slash", "/%2F/evil.example"],
    ["tab", "/\t/evil.example"],
    ["newline", "/\nevil"],
    ["relative path", "dossiers"],
    ["javascript scheme", "javascript:alert(1)"],
    ["malformed escape", "/%E0%A4%A"],
  ])("falls back to / for %s", (_label, input) => {
    expect(safeRedirectPath(input)).toBe("/");
  });
});
