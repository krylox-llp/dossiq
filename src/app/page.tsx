import { APPLICATION_TYPE_LABELS } from "@/domain/dossier";
import { container } from "@/infrastructure/container";
import { currentSandboxId } from "@/infrastructure/session/currentSandbox";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const sandboxId = await currentSandboxId();
  const { ensureSandbox, getSandboxOverview } = container();
  await ensureSandbox.execute(sandboxId);
  const { dossiers, libraryDocuments } = await getSandboxOverview.execute(sandboxId);

  return (
    <main className="mx-auto max-w-4xl p-4 sm:p-8">
      <header className="mb-8 flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-neutral-900 font-bold text-white">D</span>
        <h1 className="text-xl font-semibold">Drafty</h1>
      </header>

      <section className="mb-10">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-neutral-500">Dossiers</h2>
        {dossiers.length === 0 ? (
          <p className="text-sm text-neutral-600">Your sandbox is being prepared. Refresh in a moment.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {dossiers.map((dossier) => (
              <li key={dossier.id} className="rounded-xl border border-neutral-200 bg-white p-5" data-testid="dossier">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="mr-2 text-lg font-semibold">{dossier.productName}</h3>
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                    {dossier.format}
                  </span>
                  <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs font-medium text-neutral-700">
                    India ({dossier.targetAuthority})
                  </span>
                </div>
                <p className="mt-1 text-sm text-neutral-600">
                  {dossier.dosageForm} · {dossier.strengths.join(", ")} · {APPLICATION_TYPE_LABELS[dossier.applicationType]}
                </p>
                <p className="mt-3 text-sm text-neutral-700">
                  {dossier.sectionCount} Sections · {dossier.draftedDocumentCount} of {dossier.documentCount} Documents drafted
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-neutral-500">Document Library</h2>
        <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 bg-white">
          {libraryDocuments.map((document) => (
            <li key={document.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3" data-testid="library-document">
              <div>
                <p className="text-sm font-medium">{document.title}</p>
                <p className="text-xs text-neutral-500">
                  {document.category} · {document.fileName}
                </p>
              </div>
              <span className="text-xs text-neutral-500">v{document.latestVersionNumber}</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
