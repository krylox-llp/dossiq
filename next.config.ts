import path from "node:path";
import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

/**
 * Origins the browser contacts directly: Supabase Auth (session cookies),
 * Storage (PDF uploads and the signed PDF URLs shown in the viewer iframe) and
 * their websocket counterparts. NEXT_PUBLIC_SUPABASE_URL is set on Vercel and
 * when running local Supabase, but a build without env vars must still work, so
 * the hosted wildcard is always allowed.
 */
function supabaseOrigins(): { http: string[]; ws: string[] } {
  const urls = [process.env.NEXT_PUBLIC_SUPABASE_URL];
  if (isDev) urls.push("http://127.0.0.1:54321", "http://localhost:54321");

  const http = new Set(["https://*.supabase.co"]);
  const ws = new Set(["wss://*.supabase.co"]);
  for (const value of urls) {
    if (!value) continue;
    try {
      const url = new URL(value);
      http.add(url.origin);
      ws.add(`${url.protocol === "https:" ? "wss:" : "ws:"}//${url.host}`);
    } catch {
      // A malformed value is reported by authEnv() when the app uses it.
    }
  }
  return { http: [...http], ws: [...ws] };
}

/**
 * Content-Security-Policy for the app as it is built: no third-party scripts or
 * stylesheets (next/font self-hosts Inter and Geist Mono), Google sign-in is a
 * top-level redirect, Resend and remote PDF fetches happen server-side.
 *
 * - script-src 'unsafe-inline': Next.js streams hydration data in inline script
 *   tags. A nonce would work but forces every page to render dynamically, which
 *   the statically pre-rendered marketing pages do not want.
 * - style-src 'unsafe-inline': Tailwind ships a stylesheet, but TipTap writes
 *   inline style attributes (text alignment, table widths) as you edit.
 * - 'unsafe-eval' in development only, for the dev server's hot reload runtime.
 */
function contentSecurityPolicy(): string {
  const { http, ws } = supabaseOrigins();
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": ["'self'", "'unsafe-inline'", ...(isDev ? ["'unsafe-eval'"] : [])],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:", ...http],
    "font-src": ["'self'", "data:"],
    "connect-src": ["'self'", ...http, ...ws],
    // The PDF viewer embeds Storage signed URLs in an iframe.
    "frame-src": ["'self'", "blob:", ...http],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };
  return Object.entries(directives)
    .map(([directive, sources]) => [directive, ...sources].join(" "))
    .join("; ");
}

/**
 * Directives that cannot change how the app's own resources load, so they are
 * enforced now: no framing, no plugin content, no injected <base>, and forms
 * only submit to Dossiq itself (every form in the app posts a server action).
 */
const ENFORCED_CSP = "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Content-Security-Policy", value: ENFORCED_CSP },
  // The full policy, report-only until the Google sign-in redirect and a Storage
  // PDF in the viewer have been exercised in production; then move it to
  // Content-Security-Policy.
  { key: "Content-Security-Policy-Report-Only", value: contentSecurityPolicy() },
];

const nextConfig: NextConfig = {
  // Pin the workspace root: a stray lockfile higher up the tree confuses inference.
  outputFileTracingRoot: path.join(__dirname),
  // Lets a verification build use its own folder while `next dev` keeps `.next`.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Landing page screenshots are served at higher quality than the default 75.
  images: { qualities: [75, 90] },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
