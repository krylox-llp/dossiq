/**
 * Post-login redirects may only go to a path on this site. Anything else —
 * absolute URLs, protocol-relative `//host`, backslash tricks browsers treat
 * as `//` (`/\host`, `/%5Chost`), control characters — falls back to "/".
 */

const FALLBACK = "/";
const PROBE_ORIGIN = "http://drafty.invalid";
const FORBIDDEN = /[\\\u0000-\u001f\u007f]/;

function decodedOrNull(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

export function safeRedirectPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return FALLBACK;

  const decoded = decodedOrNull(next);
  if (decoded === null || FORBIDDEN.test(next) || FORBIDDEN.test(decoded) || decoded.startsWith("//")) {
    return FALLBACK;
  }

  const url = new URL(next, PROBE_ORIGIN);
  if (url.origin !== PROBE_ORIGIN) return FALLBACK;
  return `${url.pathname}${url.search}${url.hash}`;
}
