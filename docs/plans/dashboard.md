# Dashboard plan (v1)

Decisions (2026-12-08): portfolio overview as the first screen after sign-in;
build the UI on mock data first; organisations with invites; blocks = summary
stats, dossier list with progress, needs attention, recent activity.

Visual language: same as the login page (Inter, brand blue `#006AF5`, navy ink,
white cards with `shadow-card`, pale-blue canvas, uppercase eyebrow labels).

## Layout

```
┌──────────────────────────────────────────────────────────────────────────┐
│ ▣ Dossiq   Dashboard  Dossiers  Library  Team        [Acme Pharma ▾] (JD)│
├──────────────────────────────────────────────────────────────────────────┤
│ OVERVIEW                                                                 │
│ Good morning, Jagadeesh                                   [+ New dossier]│
│                                                                          │
│ ┌ Active dossiers ┐ ┌ In review ──────┐ ┌ Changes req. ──┐ ┌ Approved ──┐│
│ │ 4               │ │ 12 documents    │ │ 3 documents    │ │ 18 this wk ││
│ └─────────────────┘ └─────────────────┘ └────────────────┘ └────────────┘│
│                                                                          │
│ ┌ Dossiers ───────────────────────────────┐ ┌ Needs attention ── 5 ────┐ │
│ │ Paracetamol 500 mg Tablets   CDSCO  CTD │ │ ⓘ 3.2.P.5.1 Specs        │ │
│ │ M1 ███ M2 ██░ M3 █░░ M4 ░░░ M5 ░░░  38% │ │   Review requested [Review]│
│ │ Drafting · 3 members · updated 2h ago   │ │ ⚠ 1.2 Cover letter       │ │
│ │─────────────────────────────────────────│ │   4 placeholders [Resolve]│ │
│ │ Metformin ER 500 mg  …                  │ │ ✎ 2.3 QOS                 │ │
│ └─────────────────────────────────────────┘ │   Changes requested [Open]│ │
│                                             └──────────────────────────┘ │
│ ┌ Recent activity ───────────────────────────────────────────────────────┐│
│ │ (PS) Priya approved 3.2.S.4.1 Specification · Paracetamol · 12 min ago ││
│ │ (AI) Draft generated for 2.3.P Drug product · Metformin · 1 h ago      ││
│ └────────────────────────────────────────────────────────────────────────┘│
└──────────────────────────────────────────────────────────────────────────┘
```

Mobile: single column; order = stats (2×2), needs attention, dossiers, activity.
Empty organisation: one card, "Create your first dossier", primary button.

## Domain (types only in v1; becomes the schema later)

- **Organisation** → **Member** (role: admin / author / reviewer)
- **Dossier**: product name, dosage form, strengths, target authority (CDSCO first),
  application type, format (CTD)
- **Section**: CTD code (e.g. `3.2.P.5.1`), module 1–5, title, required
- **Document**: section, title, status `empty → drafted → in_review → approved`
  (or `changes_requested`), unresolved placeholder count
- **ActivityEvent**: actor (member or Assistant), action, document, time

## Architecture

- `src/domain/dashboard/` — types + pure `summariseDashboard(snapshot, now)`
  returning stats, per-module progress, attention items (ranked) and activity.
  All the rules live here and are unit tested.
- `src/application/getDashboard.ts` — use case behind a `DashboardSource` port.
- `src/infrastructure/mock/mockDashboardSource.ts` — realistic fictional data
  (3–4 dossiers, ~80 sections each). Swapped for a Supabase source later with no
  UI change.
- `src/app/(app)/` — route group with the app shell (top nav, org switcher, user
  menu with sign-out); `page.tsx` is the dashboard; one component per block.

## Steps

1. App shell: `(app)` layout, top nav, user menu (move sign-out there).
2. Domain types + `summariseDashboard` with tests (progress = approved required
   documents ÷ required documents, per module and overall; attention ranking).
3. Mock data source + `getDashboard` use case.
4. Dashboard blocks: stats, dossier list, needs attention, recent activity.
5. Empty, loading (`loading.tsx` skeleton) and error states; mobile pass.
6. **Next phase:** organisations & invites in Supabase (tables + RLS, invite by
   email or allowed domain). Until then, sign-in is open to any Google account,
   so the login page's "invite-only" line is not yet true.
7. **Next phase:** real tables replace the mock source.

## Resolved defaults

- Target authority in v1: CDSCO only.
- Progress counts approved required documents only.
- Library and Team are hidden until built.
