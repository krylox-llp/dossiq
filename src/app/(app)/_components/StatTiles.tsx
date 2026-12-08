import type { DashboardStats } from "@/domain/dashboard/summariseDashboard";

/** One strip of key numbers, divided rather than boxed. */
export function StatTiles({ stats }: { stats: DashboardStats }) {
  const tiles = [
    { label: "Active dossiers", value: stats.activeDossiers },
    { label: "In review", value: stats.documentsInReview },
    { label: "Changes requested", value: stats.changesRequested },
    { label: "Approved, last 7 days", value: stats.approvedThisWeek },
  ];
  return (
    <dl className="grid grid-cols-2 divide-hairline rounded-lg border border-hairline bg-white sm:grid-cols-4 sm:divide-x">
      {tiles.map((tile) => (
        <div key={tile.label} className="px-5 py-4">
          <dt className="text-xs font-medium text-muted">{tile.label}</dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums text-ink">{tile.value}</dd>
        </div>
      ))}
    </dl>
  );
}
