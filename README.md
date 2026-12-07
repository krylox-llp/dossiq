# Drafty

Draft, review and compile CTD dossiers for pharma manufacturers — demo (v1).

- Vocabulary: [`GLOSSARY.md`](GLOSSARY.md)
- Build plan: [`docs/build-plan.md`](docs/build-plan.md)
- Decisions: [`docs/adr/`](docs/adr)

## Architecture

```
src/
  domain/          Pure model: Dossier inputs, Draft content + Placeholders,
                   Document Status state machine, Template Structure generator,
                   CDSCO templates (data). No framework imports.
  application/     Use cases (CreateDossier, EnsureSandbox, SeedDemoSandbox,
                   GetSandboxOverview) and the ports they need.
  infrastructure/  Adapters: Drizzle/Postgres repositories, Supabase Storage,
                   pdf-lib renderer, signed-cookie session, composition root.
  app/, middleware.ts
                   Next.js: passcode gate, sandbox cookie, pages.
```

Dependencies point inward: `app → infrastructure → application → domain`.
Every repository method takes the sandbox id and scopes its queries by it.

## Local development

Requires Node 22, pnpm, Docker and the Supabase CLI.

```bash
pnpm install
supabase start                      # local Postgres + Storage
cp .env.example .env.local          # then fill SUPABASE_SERVICE_ROLE_KEY from `supabase status`
pnpm db:migrate                     # apply drizzle/ migrations
pnpm dev                            # http://localhost:3000, passcode = DEMO_PASSCODE
```

> Next.js never overrides variables already set in your shell. If your shell
> profile exports `SUPABASE_URL` (or others) for another project, unset them
> before `pnpm dev`, e.g. `env -u SUPABASE_URL pnpm dev`.

Checks: `pnpm typecheck && pnpm lint && pnpm test && pnpm build`.

Each visitor gets a sandbox on first visit (cookie `drafty_sandbox`), seeded
with the fictional Paracetamol 500 mg Dossier and Document Library.

## Hosted (Supabase project + Vercel) — not done yet

1. Get the database password for the Supabase project `dossier`
   (ref `hkflbzjmeonrqaqyposj`) from the dashboard.
2. Apply migrations: `DATABASE_URL=<session pooler URL> pnpm db:migrate`.
3. `npx vercel login && npx vercel link`, then set env vars in Vercel:
   - `DATABASE_URL` — the **transaction pooler** URL (port 6543)
   - `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
   - `DEMO_PASSCODE`, `SESSION_SECRET` (32+ random characters)
4. `npx vercel deploy --prod`.

The storage bucket (`drafty`, private) is created on first use.
