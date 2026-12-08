"use client";

/** Shown if loading the dashboard fails. */
export default function DashboardError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div role="alert" className="rounded-lg border border-hairline bg-white px-6 py-12 text-center">
        <h1 className="text-base font-semibold text-ink">The dashboard couldn’t load</h1>
        <p className="mt-1 text-sm text-muted">Please try again. If it keeps happening, contact your administrator.</p>
        <button
          type="button"
          onClick={reset}
          className="mt-6 h-9 rounded-md bg-brand px-3.5 text-sm font-medium text-white transition-colors hover:bg-brand-hover"
        >
          Try again
        </button>
      </div>
    </main>
  );
}
