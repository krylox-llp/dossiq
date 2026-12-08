"use client";

import { DASHBOARD_PATH } from "@/app/routes";
import Link from "next/link";
import { useEffect } from "react";

/** Shown if a dossier fails to open; keeps a way back to the dashboard. */
export default function DossierError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas p-6">
      <div role="alert" className="w-full max-w-md rounded-lg border border-hairline bg-white p-8 text-center">
        <h1 className="text-lg font-semibold text-ink">This dossier couldn’t be opened</h1>
        <p className="mt-1 text-sm text-muted">Please try again. If it keeps happening, contact your administrator{error.digest ? ` (reference ${error.digest})` : ""}.</p>
        <div className="mt-6 flex justify-center gap-2">
          <button type="button" onClick={reset} className="h-9 rounded-md bg-brand px-4 text-sm font-medium text-white hover:bg-brand-hover">
            Try again
          </button>
          <Link href={DASHBOARD_PATH} className="inline-flex h-9 items-center rounded-md border border-slate-300 px-4 text-sm font-medium text-body hover:bg-slate-50">
            Go to dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
