import { DASHBOARD_PATH } from "@/app/routes";
import Link from "next/link";
import { BrandMark } from "@/app/BrandMark";
import { signOut } from "@/app/login/actions";
import { isCurrentUserAdmin, requireMemberPage } from "@/infrastructure/auth/membership";
import { currentUser } from "@/infrastructure/auth/serverAuth";
import { DEMO_ORGANISATION } from "@/infrastructure/container";
import { initials } from "./_components/format";
import { NavLinks } from "./_components/NavLinks";

/** Signed-in app shell: left sidebar (navigation, organisation, user) and the work area. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireMemberPage();
  const [user, isAdmin] = await Promise.all([currentUser(), isCurrentUserAdmin()]);
  const displayName = user?.name ?? user?.email ?? "Signed in";

  return (
    <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-hairline bg-white lg:flex">
        <div className="flex h-14 items-center px-5">
          <Link href={DASHBOARD_PATH} aria-label="Dossiq dashboard" className="rounded-sm">
            <BrandMark />
          </Link>
        </div>

        <div className="px-3">
          <p className="truncate rounded-md border border-hairline px-3 py-2 text-sm font-medium text-ink">
            {DEMO_ORGANISATION.name}
          </p>
        </div>

        <nav aria-label="Main" className="mt-6 px-3">
          <NavLinks isAdmin={isAdmin} />
        </nav>

        <div className="mt-auto border-t border-hairline p-3">
          <div className="flex items-center gap-2.5 px-2 py-1.5">
            <span
              aria-hidden="true"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-200 text-[0.6875rem] font-semibold text-slate-700"
            >
              {initials(displayName)}
            </span>
            <span className="min-w-0 flex-1 truncate text-sm text-ink">{displayName}</span>
          </div>
          <form action={signOut}>
            <button
              type="submit"
              className="mt-1 w-full rounded-md px-3 py-2 text-left text-sm text-muted hover:bg-slate-50 hover:text-ink"
            >
              Sign out
            </button>
          </form>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="flex h-14 items-center gap-3 border-b border-hairline bg-white px-4 lg:hidden">
        <Link href={DASHBOARD_PATH} aria-label="Dossiq dashboard" className="rounded-sm">
          <BrandMark />
        </Link>
        <nav aria-label="Main" className="ml-auto">
          <NavLinks orientation="horizontal" isAdmin={isAdmin} />
        </nav>
        <form action={signOut}>
          <button type="submit" className="rounded-md px-2 py-1.5 text-sm text-muted hover:text-ink">
            Sign out
          </button>
        </form>
      </header>

      <div className="min-w-0">{children}</div>
    </div>
  );
}
