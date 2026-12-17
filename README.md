# Dossiq

AI dossier drafter. Next.js app with Google sign-in via Supabase Auth.

```
src/
  app/             Pages: / (signed-in home), /login, /auth/callback (OAuth code exchange).
  middleware.ts    Refreshes the Supabase session; redirects signed-out visitors to /login.
  infrastructure/  Supabase Auth clients (middleware + server), env config, safe redirects.
```

## Local development

Requires Node 22 and pnpm.

```bash
pnpm install
cp .env.example .env.local   # fill NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
pnpm dev                     # http://localhost:3000 → Continue with Google
```

Checks: `pnpm typecheck && pnpm lint && pnpm test && pnpm build`.

A database that predates the stored placeholder count holds 0 for every
Document, so dashboards under-report blanks. `DATABASE_URL=… pnpm
db:backfill-placeholders` prints each Document whose stored count differs from
its Draft content (id, dossier, old → new, delta); add `--apply` to write. It
changes only `unresolved_placeholders` — `updated_at` and `updated_by` stay, so
no phantom user edit appears — and re-running it is safe and updates nothing.

> Next.js never overrides variables already set in your shell, so don't export
> `NEXT_PUBLIC_SUPABASE_*` in your shell profile.

## Google sign-in setup

1. Google Cloud Console → OAuth client (type *Web application*), authorised
   redirect URI `<NEXT_PUBLIC_SUPABASE_URL>/auth/v1/callback`
   (local Supabase: `http://127.0.0.1:54321/auth/v1/callback`).
2. Supabase dashboard → Authentication → Sign In / Providers → Google: paste the
   client id and secret. Under URL Configuration set the Site URL and add
   `http://localhost:3000/auth/callback**` and `https://<your-domain>/auth/callback**`
   to the redirect allow-list.
   For local Supabase instead, set `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` /
   `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET` (read by `supabase/config.toml`) and restart it.

## Invite-only access

Only emails on the `members` list can sign in; anyone else is signed straight
back out after Google sign-in. People ask for access with the landing page's
“Request access” form: the request is stored, the team is emailed
(`ACCESS_REQUESTS_TO`, or the sender address) and the requester gets a
confirmation, all via Resend. Admins review requests at `/admin/access`;
approving adds the member and emails them an invitation to sign in.

The first admin must be added directly in the database
(`insert into members (email, organisation_id, role) values ('you@company.com', 'demo-org', 'admin')`).

## Deploying (Vercel)

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` before
building (`NEXT_PUBLIC_*` values are inlined at build time), plus `DATABASE_URL`.
