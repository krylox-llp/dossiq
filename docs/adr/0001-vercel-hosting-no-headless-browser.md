# 0001 — Host on Vercel with Supabase and render PDFs without a headless browser

- Status: Accepted
- Date: 2026-12-07

## Context

The demo must be reachable at a URL that can be sent to prospects, so it is hosted on Vercel. Vercel functions are serverless: no durable local filesystem, size limits on function bundles, and cold starts. Two earlier assumptions break under that:

- SQLite on local disk does not persist between invocations.
- Rendering Drafts to PDF with a full Chromium (Playwright) is heavy for a serverless function: large bundle, slow cold start, fragile packaging (`@sparticuz/chromium`).

## Decision

- **Data:** Postgres hosted on Supabase, accessed via Drizzle.
- **Files:** Supabase Storage for uploaded PDFs, Library Documents and Compilation ZIPs.
- **PDF rendering:** Drafts (TipTap JSON) are rendered directly to PDF with **pdfmake** (pure JavaScript). **pdf-lib** merges PDFs, adds bookmarks and the table of contents, and stamps the DRAFT watermark. No headless browser anywhere.
- **Demo isolation:** each visitor gets a cookie-scoped sandbox seeded with the sample Dossier; the whole site sits behind a shared passcode.

## Consequences

- Draft PDFs look like structured documents, not like the in-app editor pixel-for-pixel; any editor feature (e.g. a new block type) needs an explicit pdfmake mapping.
- Moving to browser-fidelity rendering later means reintroducing Chromium or an external rendering service.
- Running fully offline/local is no longer the primary path; local development needs a Supabase project (or the Supabase CLI's local stack).

## Alternatives considered

- **Local-only demo with SQLite + Playwright:** simplest stack, but cannot be shared as a link.
- **Vercel Postgres/Neon + Vercel Blob:** equivalent capability; Supabase chosen to keep database and storage in one provider.
- **`@sparticuz/chromium` + puppeteer-core in a function:** higher-fidelity HTML→PDF, rejected for bundle size, cold starts and brittleness.
