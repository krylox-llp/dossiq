/**
 * What the app serves at a given path, so middleware can tell "this route needs
 * a session" apart from "no route matches this path". Only the former redirects
 * to the login page; an unknown path is left alone so Next.js renders the
 * not-found page. Keep SESSION_ROUTES in step with the pages under src/app.
 */

/** Marketing pages, their crawler and social-preview files, and the sign-in flow. */
const PUBLIC_PATHS = new Set([
  "/",
  "/security",
  "/robots.txt",
  "/sitemap.xml",
  "/opengraph-image",
  "/login",
  "/auth/callback",
]);

/** Pages that exist and require a signed-in user. */
const SESSION_ROUTES: readonly RegExp[] = [
  /^\/dashboard$/,
  /^\/dossiers\/new$/,
  /^\/dossiers\/[^/]+$/,
  /^\/dossiers\/[^/]+\/edit$/,
  /^\/admin\/access$/,
  /^\/trash$/,
];

export type RouteAccess = "public" | "session" | "missing";

export function routeAccess(pathname: string): RouteAccess {
  // Next.js redirects a trailing slash away, but middleware can see one first.
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") || "/" : pathname;
  if (PUBLIC_PATHS.has(path)) return "public";
  if (SESSION_ROUTES.some((route) => route.test(path))) return "session";
  return "missing";
}
