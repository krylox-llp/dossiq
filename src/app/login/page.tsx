import Link from "next/link";
import { DASHBOARD_PATH } from "@/app/routes";
import { redirect } from "next/navigation";
import { BrandMark } from "@/app/BrandMark";
import { safeRedirectPath } from "@/infrastructure/auth/safeRedirectPath";
import { signOut } from "@/app/login/actions";
import { isCurrentUserMember } from "@/infrastructure/auth/membership";
import { currentUser } from "@/infrastructure/auth/serverAuth";
import { GoogleSignInButton } from "./GoogleSignInButton";

export const metadata = { title: "Sign in" };

export const dynamic = "force-dynamic";

const ASSURANCES = [
  "CTD Modules 1–5 laid out for you",
  "Draft in the app or attach PDFs",
  "AI Assistant for every section",
  "Templates per regulatory authority",
] as const;

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  const destination = safeRedirectPath(next, DASHBOARD_PATH);
  const user = await currentUser();
  const invited = user ? await isCurrentUserMember() : false;
  if (user && invited) redirect(destination);
  const notInvited = error === "not_invited" || (user !== null && !invited);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="border-b border-hairline">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link href="/" aria-label="Dossiq home" className="rounded-sm">
            <BrandMark />
          </Link>
          <Link href="/" className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[0.9375rem] font-medium text-muted hover:bg-slate-50 hover:text-ink">
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m15 18-6-6 6-6" />
            </svg>
            Back to home
          </Link>
        </div>
      </header>

      <div className="flex-1 bg-gradient-to-b from-canvas to-white">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-12 lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-20 lg:py-24">
          <main className="order-1 lg:order-2">
            <div className="rounded-xl bg-white p-6 shadow-card sm:p-10">
              <h1 className="text-2xl font-bold tracking-tight text-ink">Sign in</h1>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">
                Use your organisation’s Google account to open your workspace.
              </p>

              {notInvited ? (
                <div role="alert" className="mt-6 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                  <p className="font-semibold">This Google account isn’t invited yet</p>
                  <p className="mt-1">
                    Dossiq is invite-only.{" "}
                    <Link href="/#request-access" className="font-medium underline">Request access</Link>{" "}
                    and we’ll email an invitation once your workspace is ready.
                  </p>
                  {user && (
                    <form action={signOut} className="mt-2">
                      <button type="submit" className="font-medium underline">
                        Sign out and use another account
                      </button>
                    </form>
                  )}
                </div>
              ) : (
                error && (
                  <div role="alert" className="mt-6 flex gap-3 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
                    <AlertIcon />
                    <p>Google sign-in didn’t complete. Please try again.</p>
                  </div>
                )
              )}

              <div className="mt-8">
                <GoogleSignInButton next={destination} />
              </div>

              <div className="mt-8 flex items-start gap-3 border-t border-hairline pt-6">
                <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                  <ShieldIcon />
                </span>
                <p className="text-sm leading-relaxed text-muted">
                  Invite-only access. Sign-in is handled by Google, and Dossiq never sees or stores your password.
                </p>
              </div>
            </div>

            <p className="mt-6 text-center text-sm text-muted">
              Not invited yet?{" "}
              <Link href="/#request-access" className="font-medium text-brand-text hover:underline">Request access</Link>
            </p>
          </main>

          <section aria-labelledby="pitch" className="order-2 lg:order-1">
            <p className="text-sm font-semibold uppercase tracking-[0.12em] text-brand-text">AI-native dossier platform</p>
            <h2 id="pitch" className="mt-4 text-4xl font-bold leading-[1.1] tracking-tight text-ink sm:text-5xl">
              The AI-native way to build regulatory dossiers.
            </h2>
            <p className="mt-6 max-w-xl text-[1.0625rem] leading-relaxed text-muted">
              Lay out your CTD dossier for the target authority, draft every section with the AI Assistant, and keep every certificate
              and report in one place.
            </p>
            <ul className="mt-8 grid max-w-xl gap-x-6 gap-y-3 text-[0.9375rem] text-muted sm:grid-cols-2">
              {ASSURANCES.map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <CheckIcon />
                  {item}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      <footer className="border-t border-hairline">
        <div className="mx-auto max-w-6xl px-6 py-6 text-sm text-muted">© {new Date().getFullYear()} Dossiq</div>
      </footer>
    </div>
  );
}

function CheckIcon() {
  return (
    <svg aria-hidden="true" className="shrink-0 text-brand" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg aria-hidden="true" className="mt-0.5 shrink-0" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 8v4M12 16h.01" />
    </svg>
  );
}
