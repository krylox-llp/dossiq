import { describe, expect, it } from "vitest";
import { routeAccess } from "./routeAccess";

const DOSSIER_ID = "19e4d8a7-0125-42c9-b886-2a7520a8ab62";

describe("routeAccess", () => {
  it.each(["/", "/security", "/robots.txt", "/sitemap.xml", "/opengraph-image", "/login", "/auth/callback", "/"])(
    "serves %s to anyone",
    (path) => {
      expect(routeAccess(path)).toBe("public");
    },
  );

  it.each([
    "/dashboard",
    "/dossiers/new",
    `/dossiers/${DOSSIER_ID}`,
    `/dossiers/${DOSSIER_ID}/edit`,
    "/admin/access",
    "/trash",
  ])("requires a session for %s", (path) => {
    expect(routeAccess(path)).toBe("session");
  });

  it.each([
    "/no-such-page",
    "/dashboard/extra",
    "/dossiers",
    "/dossiers/a/b/c",
    "/admin",
    "/login/extra",
    "/security/details",
  ])("matches no route for %s", (path) => {
    expect(routeAccess(path)).toBe("missing");
  });

  it.each([
    ["/dashboard/", "session"],
    [`/dossiers/${DOSSIER_ID}/`, "session"],
    ["/no-such-page/", "missing"],
  ])("ignores a trailing slash on %s", (path, expected) => {
    expect(routeAccess(path)).toBe(expected);
  });
});
