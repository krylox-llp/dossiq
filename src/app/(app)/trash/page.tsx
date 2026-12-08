import { container, DEMO_ORGANISATION } from "@/infrastructure/container";
import { timeAgo } from "../_components/format";
import { TrashActions } from "./TrashActions";

export const metadata = { title: "Trash" };

export const dynamic = "force-dynamic";

export default async function TrashPage() {
  const trashed = await container().dossierAdmin.trashed(DEMO_ORGANISATION.id);
  const now = new Date();

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-8">
      <h1 className="text-xl font-semibold text-ink">Trash</h1>
      <p className="mt-0.5 text-sm text-muted">Dossiers moved to the Trash. Restore one to bring it back, or delete it permanently.</p>

      {trashed.length === 0 ? (
        <div className="mt-6 rounded-lg border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <h2 className="text-base font-semibold text-ink">The Trash is empty</h2>
        </div>
      ) : (
        <section aria-label="Trashed dossiers" className="mt-6 rounded-lg border border-hairline bg-white">
          <ul className="divide-y divide-hairline">
            {trashed.map((dossier) => (
              <li key={dossier.id} className="flex flex-wrap items-center gap-4 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-ink">{dossier.productName}</p>
                  <p className="text-xs text-muted">
                    Moved to Trash <time dateTime={dossier.deletedAt.toISOString()}>{timeAgo(dossier.deletedAt, now)}</time>
                  </p>
                </div>
                <TrashActions dossierId={dossier.id} productName={dossier.productName} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
