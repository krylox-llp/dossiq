import Link from "next/link";
import type { ActivityAction } from "@/domain/dashboard/model";
import type { ActivityEntry } from "@/domain/dashboard/summariseDashboard";
import { Panel } from "./Card";
import { timeAgo } from "./format";

const VERBS: Record<ActivityAction, string> = {
  drafted: "drafted",
  generated: "generated a draft of",
  submitted_for_review: "sent for review",
  changes_requested: "requested changes on",
  approved: "approved",
  uploaded: "uploaded a PDF for",
  linked: "added a PDF from a link to",
};

export function ActivityFeed({ entries, now }: { entries: readonly ActivityEntry[]; now: Date }) {
  return (
    <Panel title="Recent activity" titleId="activity">
      {entries.length === 0 ? (
        <p className="px-4 py-6 text-sm text-muted">No activity yet.</p>
      ) : (
        <ol className="divide-y divide-hairline">
          {entries.map((entry) => (
            <li key={entry.id}>
              <Link href={`/dossiers/${entry.dossierId}?document=${entry.documentId}`} className="block px-4 py-3 hover:bg-slate-50">
                <span className="block text-sm text-body">
                  <span className="font-medium text-ink">{entry.actorName ?? "Assistant"}</span> {VERBS[entry.action]}{" "}
                  <span className="text-ink">{entry.sectionCode}</span>
                </span>
                <span className="mt-0.5 block truncate text-xs text-muted">
                  {entry.productName} · <time dateTime={entry.at.toISOString()}>{timeAgo(entry.at, now)}</time>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}
