import Link from "next/link";
import type { DossierStage, DossierSummary } from "@/domain/dashboard/summariseDashboard";
import { Panel } from "./Card";
import { DossierActionsMenu } from "./DossierActionsMenu";
import { percent, timeAgo } from "./format";

const STAGES: Record<DossierStage, { label: string; dot: string }> = {
  not_started: { label: "Not started", dot: "bg-slate-400" },
  drafting: { label: "Drafting", dot: "bg-brand" },
  in_review: { label: "In review", dot: "bg-amber-500" },
  ready_to_compile: { label: "Ready to compile", dot: "bg-brand-hover" },
};

export function DossierTable({ dossiers, now }: { dossiers: readonly DossierSummary[]; now: Date }) {
  return (
    <Panel title="Dossiers" titleId="dossiers" aside={`${dossiers.length} total`}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[42rem] text-sm">
          <thead>
            <tr className="border-b border-hairline text-left text-xs text-muted">
              <th scope="col" className="px-4 py-2.5 font-medium">Product</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Authority</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Stage</th>
              <th scope="col" className="w-44 px-4 py-2.5 font-medium">Approved</th>
              <th scope="col" className="px-4 py-2.5 text-right font-medium">Updated</th>
              <th scope="col" className="w-12 px-2 py-2.5">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {dossiers.map((dossier) => {
              const stage = STAGES[dossier.stage];
              const value = dossier.overallProgress === null ? 0 : Math.round(dossier.overallProgress * 100);
              return (
                <tr key={dossier.id}>
                  <td className="px-4 py-3">
                    <Link href={`/dossiers/${dossier.id}`} className="font-medium text-ink hover:text-brand-text hover:underline">
                      {dossier.productName}
                    </Link>
                    <p className="text-xs text-muted">
                      {dossier.dosageForm} · {dossier.strengths.join(", ")}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-body">{dossier.targetAuthority}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-2 whitespace-nowrap text-body">
                      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${stage.dot}`} />
                      {stage.label}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div
                        role="progressbar"
                        aria-label={`${dossier.productName}: required documents approved`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={value}
                        className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200"
                      >
                        <div className="h-full rounded-full bg-brand" style={{ width: `${value}%` }} />
                      </div>
                      <span className="w-9 text-right tabular-nums text-body">{percent(dossier.overallProgress)}</span>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right text-muted">
                    {dossier.updatedAt ? timeAgo(dossier.updatedAt, now) : "—"}
                  </td>
                  <td className="px-2 py-3">
                    <DossierActionsMenu dossierId={dossier.id} productName={dossier.productName} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
