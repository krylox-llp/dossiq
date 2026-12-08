"use client";

import Link, { useLinkStatus } from "next/link";
import { useMemo, useState } from "react";
import { buildSectionTree, sectionPath, type SectionNode, type WorkspaceSection } from "@/domain/workspace/workspace";

/** The CTD structure as folders; Documents open in the editor via `?section=`. */
export function SectionTree({
  dossierId,
  sections,
  selectedSectionId,
}: {
  dossierId: string;
  sections: readonly WorkspaceSection[];
  selectedSectionId: string | null;
}) {
  const tree = useMemo(() => buildSectionTree(sections), [sections]);
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => {
    const open = new Set<string>();
    if (selectedSectionId) for (const section of sectionPath(sections, selectedSectionId)) open.add(section.id);
    return open;
  });
  const toggle = (id: string) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-2 py-3">
      <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-wider text-muted">Sections</p>
      <ul className="text-sm">
        {tree.map((node) => (
          <TreeNode
            key={node.id}
            node={node}
            depth={0}
            dossierId={dossierId}
            selectedSectionId={selectedSectionId}
            expanded={expanded}
            onToggle={toggle}
          />
        ))}
      </ul>
    </div>
  );
}

function TreeNode({
  node,
  depth,
  dossierId,
  selectedSectionId,
  expanded,
  onToggle,
}: {
  node: SectionNode;
  depth: number;
  dossierId: string;
  selectedSectionId: string | null;
  expanded: ReadonlySet<string>;
  onToggle: (id: string) => void;
}) {
  const indent = { paddingLeft: `${0.5 + depth * 0.875}rem` };
  const label = node.parentId === null ? `Module ${node.module} · ${node.title}` : `${node.code} ${node.title}`;

  if (node.kind === "group") {
    const open = expanded.has(node.id);
    return (
      <li>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => onToggle(node.id)}
          style={indent}
          className="flex w-full items-center gap-1.5 rounded-md py-1.5 pr-2 text-left text-body hover:bg-slate-50"
        >
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className={`shrink-0 text-muted transition-transform motion-reduce:transition-none ${open ? "rotate-90" : ""}`}>
            <path d="m9 6 6 6-6 6" />
          </svg>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className="shrink-0 text-brand">
            <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
          </svg>
          <span className="truncate" title={label}>
            {label}
          </span>
        </button>
        {open && (
          <ul>
            {node.children.map((child) => (
              <TreeNode
                key={child.id}
                node={child}
                depth={depth + 1}
                dossierId={dossierId}
                selectedSectionId={selectedSectionId}
                expanded={expanded}
                onToggle={onToggle}
              />
            ))}
          </ul>
        )}
      </li>
    );
  }

  const selected = node.id === selectedSectionId;
  const started = node.document && node.document.status !== "empty";
  const isPdf = node.document ? node.document.source !== "draft" : node.kind === "pdf";
  return (
    <li>
      <Link
        href={`/dossiers/${dossierId}?section=${node.id}`}
        aria-current={selected ? "page" : undefined}
        style={indent}
        className="flex items-center gap-2 rounded-md py-1.5 pr-2 text-body hover:bg-slate-50 aria-[current=page]:bg-brand-soft aria-[current=page]:font-medium aria-[current=page]:text-brand-text"
      >
        <span className="flex w-3.5 shrink-0 justify-center">
          {isPdf ? (
            <span className={`text-[0.5625rem] font-semibold ${started ? "text-brand" : "text-muted"}`} role="img" aria-label={started ? "PDF added" : "PDF needed"}>
              PDF
            </span>
          ) : (
            <span
              className={`h-2 w-2 rounded-full ${started ? "bg-brand" : "border border-slate-400"}`}
              aria-label={started ? "Drafted" : "Empty"}
              role="img"
            />
          )}
        </span>
        <span className="truncate" title={label}>
          {label}
        </span>
        <PendingIndicator />
      </Link>
    </li>
  );
}

/** Spinner on the Section being opened, while the server loads it. */
function PendingIndicator() {
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return (
    <svg role="status" aria-label="Opening" className="ml-auto shrink-0 text-brand motion-safe:animate-spin" width="14" height="14" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
