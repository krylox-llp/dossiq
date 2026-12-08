import Link from "next/link";
import { container, DEMO_ORGANISATION } from "@/infrastructure/container";
import { ActivityFeed } from "../_components/ActivityFeed";
import { AttentionList } from "../_components/AttentionList";
import { DossierTable } from "../_components/DossierTable";
import { StatTiles } from "../_components/StatTiles";
import { TrashedNotice } from "../_components/TrashedNotice";

export const metadata = { title: "Dashboard" };

export const dynamic = "force-dynamic";

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ trashed?: string; name?: string }> }) {
  const [summary, { trashed, name }] = await Promise.all([container().getDashboard.execute(DEMO_ORGANISATION.id), searchParams]);
  const now = new Date();

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-ink">Dashboard</h1>
          <p className="mt-0.5 text-sm text-muted">Status of {summary.organisationName}’s dossiers</p>
        </div>
        <NewDossierButton />
      </div>

      {trashed && <TrashedNotice dossierId={trashed} productName={name ?? "The dossier"} />}

      {summary.dossiers.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="mt-6 flex flex-col gap-6">
          <StatTiles stats={summary.stats} />
          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
            <DossierTable dossiers={summary.dossiers} now={now} />
            <div className="flex flex-col gap-6">
              <AttentionList items={summary.attention} total={summary.attentionTotal} now={now} />
              <ActivityFeed entries={summary.activity} now={now} />
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function NewDossierButton() {
  return (
    <Link
      href="/dossiers/new"
      className="inline-flex h-9 items-center gap-1.5 rounded-md bg-brand px-3.5 text-sm font-medium text-white transition-colors hover:bg-brand-hover"
    >
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
        <path d="M12 5v14M5 12h14" />
      </svg>
      New dossier
    </Link>
  );
}

function EmptyState() {
  return (
    <div className="mt-6 rounded-lg border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
      <h2 className="text-base font-semibold text-ink">No dossiers yet</h2>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
        Create a dossier and Dossiq lays out the full CTD structure for you to draft.
      </p>
      <div className="mt-5 flex justify-center">
        <NewDossierButton />
      </div>
    </div>
  );
}
