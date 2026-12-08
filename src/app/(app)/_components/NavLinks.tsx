"use client";

import { DASHBOARD_PATH } from "@/app/routes";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  {
    href: DASHBOARD_PATH,
    label: "Dashboard",
    icon: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  },
  {
    href: "/trash",
    label: "Trash",
    icon: <path d="M3 6h18M8 6V4h8v2M6 6l1 14a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-14M10 11v6M14 11v6" />,
  },
] as const;

const ADMIN_LINK = {
  href: "/admin/access",
  label: "Access requests",
  icon: <path d="M16 11a4 4 0 1 0-8 0M4 21a8 8 0 0 1 16 0M19 8v6M22 11h-6" />,
} as const;

/** Sidebar navigation, highlighting the current section of the app. */
export function NavLinks({ orientation = "vertical", isAdmin = false }: { orientation?: "vertical" | "horizontal"; isAdmin?: boolean }) {
  const pathname = usePathname();
  const links = isAdmin ? [...LINKS, ADMIN_LINK] : LINKS;
  return (
    <ul className={orientation === "vertical" ? "space-y-0.5 text-sm" : "flex gap-1 text-sm"}>
      {links.map((link) => {
        const current = link.href === DASHBOARD_PATH ? pathname.startsWith(DASHBOARD_PATH) || pathname.startsWith("/dossiers") : pathname.startsWith(link.href);
        return (
          <li key={link.href}>
            <Link
              href={link.href}
              aria-current={current ? "page" : undefined}
              className="flex items-center gap-2.5 rounded-md px-3 py-2 font-medium text-muted hover:bg-slate-50 hover:text-ink aria-[current=page]:bg-brand-soft aria-[current=page]:text-brand-text"
            >
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                {link.icon}
              </svg>
              {link.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
