# Drafty v1 — Build plan

Vocabulary: see `GLOSSARY.md`. Hosting decision: `docs/adr/0001-vercel-hosting-no-headless-browser.md`.

Each phase ends with something demoable and deployed to Vercel.

## Phase 0 — Skeleton & hosting
- Next.js (App Router, TypeScript, Tailwind) app; Drizzle + Supabase Postgres; supabase-js (server-only, service-role) for Storage.
- Passcode gate (middleware + env var).
- Sandbox: cookie-scoped id created on first visit; every query scoped by it server-side.
- Deployed to Vercel with env wired; Supabase migrations runnable from the repo.

## Phase 1 — Domain model & templates
- Tables: sandbox, dossier, section (tree, repeatable, N/A + justification), document (draft | upload | library link, status), document status history, comment, library document + versions.
- Template data files: CDSCO Section trees for Modules 1–5 per Application Type, with per-Section boilerplate (Placeholders marked) and "required" flags.
- Template Structure generator: New Dossier inputs → Section tree (3.2.S per substance × manufacturer, 3.2.P per dosage form/strength) + pre-filled Module 1 Drafts.
- Seed: fictional Paracetamol 500 mg film-coated tablets Dossier + Library (GMP certificate, manufacturing licence, API vendor CoA), copied into each new sandbox.

## Phase 2 — Workspace (matches the mockup)
- New Dossier form.
- Left: Dossier header (Format, Target Authority, progress), Section tree with status dots, Add document (Draft / Upload PDF / Link from Library), mark Not Applicable.
- Centre: TipTap editor (headings, bold/italic/underline, tables, links) with Placeholder chip node; PDF viewer for uploads and links; "newer Library version" flag.
- Autosave.

## Phase 3 — Assistant (stub)
- Right pane: prompt → suggestion → Insert into doc / Replace doc.
- Assistant provider interface with a stub returning canned per-Section text; Claude plugs in later behind the same interface.

## Phase 4 — Review
- Role switcher (Author / Reviewer).
- Status transitions: Drafted → In Review → Approved / Changes Requested; edit of Approved → Drafted with history entry.
- Comments tab: comments anchored to selected text.

## Phase 5 — PDF & Compilation
- Draft → PDF via pdfmake (mapping for every editor block incl. Placeholders); per-Document download.
- Pre-compile summary: unapproved Documents, unresolved Placeholders, Gaps.
- Compilation: eCTD-style folder tree, granular PDFs, N/A statement pages, bookmarks + TOC (pdf-lib), DRAFT watermark unless all required Documents Approved; ZIP to Storage → download.

## Phase 6 — Operations
- Vercel Cron: delete sandboxes idle > 7 days (rows + Storage files).
- Demo polish pass on the seeded Dossier.

## Later (out of v1)
- Real Assistant on Claude, Source Documents, Citations (stripped on Compilation).
- Checks view, AI consistency checks, Product Facts.
- eCTD XML backbone; more Target Authorities; real auth, RLS, Part 11 controls.
