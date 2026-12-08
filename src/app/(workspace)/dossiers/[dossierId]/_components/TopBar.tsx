"use client";

import { DASHBOARD_PATH } from "@/app/routes";
import Link from "next/link";
import { UserMenu } from "./UserMenu";
import { useWorkspaceUi } from "./workspaceUi";

const ICON_BUTTON = "flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-muted hover:bg-slate-100 hover:text-ink";

/**
 * Workspace header: back to the dashboard, a clickable breadcrumb, the pane's
 * actions, panel toggles on narrower screens, and the account menu.
 */
export function TopBar({ children, hasAssistant = false }: { children?: React.ReactNode; hasAssistant?: boolean }) {
  const { breadcrumb, user, sectionsOpen, setSectionsOpen, assistantOpen, setAssistantOpen } = useWorkspaceUi();

  return (
    <header className="flex min-w-0 items-center gap-2 border-b border-hairline bg-white px-2 [grid-area:top] sm:gap-3 sm:px-3">
      <Link href={DASHBOARD_PATH} aria-label="Back to dashboard" title="Back to dashboard" className={ICON_BUTTON}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m15 18-6-6 6-6" />
        </svg>
      </Link>
      <Link href={DASHBOARD_PATH} aria-label="Dossiq dashboard" className="hidden shrink-0 rounded-sm sm:block">
        <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" className="text-brand">
          <path fill="currentColor" d="M7 2h7.6c.5 0 1 .2 1.4.6l3.4 3.4c.4.4.6.9.6 1.4V20a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" />
          <path fill="white" d="M11 10.5h2v2.5h2.5v2H13v2.5h-2V15H8.5v-2H11z" />
        </svg>
      </Link>
      <button
        type="button"
        onClick={() => setSectionsOpen(!sectionsOpen)}
        aria-expanded={sectionsOpen}
        aria-controls="dossier-sections"
        className="flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-slate-300 px-2.5 text-sm font-medium text-body hover:bg-slate-50 lg:hidden"
      >
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M4 6h16M4 12h16M4 18h10" />
        </svg>
        Sections
      </button>

      <nav aria-label="Breadcrumb" className="min-w-0 flex-1 pl-1">
        <ol className="flex min-w-0 items-center text-sm text-muted">
          {breadcrumb.map((crumb, index) => {
            const last = index === breadcrumb.length - 1;
            return (
              <li key={`${index}-${crumb.label}`} className={`flex min-w-0 items-center ${last ? "shrink font-medium text-ink" : "hidden shrink-[2] md:flex"}`}>
                {index > 0 && <span aria-hidden="true" className="px-1.5 text-slate-400">/</span>}
                {crumb.href && !last ? (
                  <Link href={crumb.href} className="truncate rounded-sm hover:text-ink hover:underline">
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="truncate" aria-current={last ? "page" : undefined} title={crumb.label}>
                    {crumb.label}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </nav>

      {children && <div className="flex shrink-0 items-center gap-2">{children}</div>}
      {hasAssistant && (
        <button
          type="button"
          onClick={() => setAssistantOpen(!assistantOpen)}
          aria-expanded={assistantOpen}
          aria-controls="dossier-assistant"
          aria-label="Assistant"
          title="Assistant"
          className={`${ICON_BUTTON} xl:hidden ${assistantOpen ? "bg-brand-soft text-brand-text" : ""}`}
        >
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9Z" />
          </svg>
        </button>
      )}
      <span aria-hidden="true" className="mx-1 hidden h-6 w-px bg-slate-200 sm:block" />
      <UserMenu name={user.name} email={user.email} />
    </header>
  );
}
