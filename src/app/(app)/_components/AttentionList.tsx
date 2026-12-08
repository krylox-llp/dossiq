import Link from "next/link";
import type { AttentionItem, AttentionKind } from "@/domain/dashboard/summariseDashboard";
import { Panel } from "./Card";
import { waitingFor } from "./format";

const KINDS: Record<AttentionKind, { label: string; dot: string }> = {
  changes_requested: { label: "Changes requested", dot: "bg-red-600" },
  review_requested: { label: "Review requested", dot: "bg-amber-500" },
  unresolved_placeholders: { label: "Placeholders", dot: "bg-brand" },
  required_not_started: { label: "Not started", dot: "bg-slate-400" },
};

function headline(item: AttentionItem): string {
  if (item.document) return `${item.document.sectionCode} ${item.document.title}`;
  return `${item.count} required ${item.count === 1 ? "section" : "sections"} not started`;
}

function detail(item: AttentionItem, now: Date): string {
  const label = item.kind === "unresolved_placeholders" ? `${item.count} placeholders` : KINDS[item.kind].label;
  const parts = [label, item.productName];
  if (item.document) parts.push(waitingFor(item.since, now));
  return parts.join(" · ");
}

export function AttentionList({ items, total, now }: { items: readonly AttentionItem[]; total: number; now: Date }) {
  return (
    <Panel title="Needs attention" titleId="attention" aside={total > items.length ? `${items.length} of ${total}` : undefined}>
      {items.length === 0 ? (
        <p className="px-4 py-6 text-sm text-muted">Nothing needs attention right now.</p>
      ) : (
        <ul className="divide-y divide-hairline">
          {items.map((item) => (
            <li key={`${item.kind}-${item.document?.id ?? item.dossierId}`}>
              <Link
                href={item.document ? `/dossiers/${item.dossierId}?document=${item.document.id}` : `/dossiers/${item.dossierId}`}
                className="flex gap-3 px-4 py-3 hover:bg-slate-50"
              >
                <span aria-hidden="true" className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${KINDS[item.kind].dot}`} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-ink">{headline(item)}</span>
                  <span className="mt-0.5 block truncate text-xs text-muted">{detail(item, now)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
