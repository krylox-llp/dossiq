"use client";

import { DASHBOARD_PATH } from "@/app/routes";
import Link from "next/link";
import { DossierActionsMenu } from "@/app/(app)/_components/DossierActionsMenu";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { DocumentStatus } from "@/domain/documentStatus";
import type { EditorDocument } from "@/domain/draftContent";
import type { DocumentSource } from "@/domain/documents/pdf";
import {
  draftingProgress,
  sectionPath,
  type SectionKind,
  type WorkspaceDossier,
  type WorkspaceSection,
} from "@/domain/workspace/workspace";
import { DocumentPane } from "./DocumentPane";
import { EmptySectionPane } from "./EmptySectionPane";
import { PdfPane } from "./PdfPane";
import { WorkspaceUiContext, type Crumb, type WorkspaceUi } from "./workspaceUi";
import { SectionTree } from "./SectionTree";

export interface OpenDocument {
  readonly id: string;
  readonly sectionId: string;
  readonly sectionKind: SectionKind;
  readonly sectionCode: string;
  readonly sectionTitle: string;
  readonly status: DocumentStatus;
  readonly source: DocumentSource;
  readonly content: EditorDocument;
  readonly pdf: {
    readonly fileName: string;
    readonly sourceUrl: string | null;
    readonly sizeBytes: number;
    readonly viewUrl: string;
    readonly downloadUrl: string;
  } | null;
  readonly updatedAt: string;
}

/**
 * The three-pane editor: CTD folders on the left, the Document in the middle,
 * the Assistant on the right. Status changes from saves are reflected in the
 * tree without reloading.
 */
export function EditorWorkspace({
  dossier,
  sections: storedSections,
  selectedSectionId,
  document,
  pdfEnabled,
  user,
}: {
  dossier: WorkspaceDossier;
  sections: readonly WorkspaceSection[];
  selectedSectionId: string | null;
  document: OpenDocument | null;
  pdfEnabled: boolean;
  user: WorkspaceUi["user"];
}) {
  const [sectionsOpen, setSectionsOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  // Opening another section closes the narrow-screen drawers.
  useEffect(() => {
    setSectionsOpen(false);
  }, [selectedSectionId]);
  useEffect(() => {
    if (!sectionsOpen && !assistantOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setSectionsOpen(false);
      setAssistantOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sectionsOpen, assistantOpen]);
  const [statusOverrides, setStatusOverrides] = useState<Record<string, DocumentStatus>>({});
  const sections = useMemo(
    () =>
      storedSections.map((section) =>
        section.document && statusOverrides[section.document.id]
          ? { ...section, document: { ...section.document, status: statusOverrides[section.document.id] } }
          : section,
      ),
    [storedSections, statusOverrides],
  );
  const onStatusChange = useCallback(
    (documentId: string, status: DocumentStatus) => setStatusOverrides((current) => ({ ...current, [documentId]: status })),
    [],
  );

  const path = selectedSectionId ? sectionPath(sections, selectedSectionId) : [];
  const breadcrumb: Crumb[] = [
    { label: "Dossiers", href: DASHBOARD_PATH },
    { label: dossier.productName, href: `/dossiers/${dossier.id}` },
    ...path.map((section) => ({ label: sectionLabel(section) })),
  ];
  const ui: WorkspaceUi = { breadcrumb, user, sectionsOpen, setSectionsOpen, assistantOpen, setAssistantOpen };
  const progress = draftingProgress(sections);
  const selected = path.at(-1) ?? null;

  return (
    <WorkspaceUiContext.Provider value={ui}>
    <div className="grid h-screen grid-rows-[3.5rem_minmax(0,1fr)] bg-canvas [grid-template-areas:'top''main'] lg:grid-cols-[15rem_minmax(0,1fr)] lg:[grid-template-areas:'top_top''tree_main'] xl:grid-cols-[15rem_minmax(0,1fr)_19rem] 2xl:grid-cols-[16rem_minmax(0,1fr)_21rem] xl:[grid-template-areas:'top_top_top''tree_main_assistant']">
      {(sectionsOpen || assistantOpen) && (
        <div
          aria-hidden="true"
          onClick={() => {
            setSectionsOpen(false);
            setAssistantOpen(false);
          }}
          className="fixed inset-0 z-30 bg-slate-900/30 xl:hidden"
        />
      )}
      <aside
        id="dossier-sections"
        aria-label="Dossier sections"
        className={`min-h-0 flex-col border-r border-hairline bg-white [grid-area:tree] lg:static lg:z-auto lg:flex lg:w-auto lg:shadow-none ${
          sectionsOpen ? "fixed inset-y-0 left-0 z-40 flex w-80 max-w-[85vw] shadow-xl" : "hidden"
        }`}
      >
        <div className="border-b border-hairline p-4">
          <Link
            href="/dossiers/new"
            className="flex h-9 items-center justify-center gap-1.5 rounded-md bg-brand text-sm font-medium text-white transition-colors hover:bg-brand-hover"
          >
            <span aria-hidden="true">+</span> New dossier
          </Link>
          <div className="mt-4 flex items-center gap-1">
            <h2 className="min-w-0 flex-1 truncate font-semibold text-ink" title={dossier.productName}>
              {dossier.productName}
            </h2>
            <DossierActionsMenu dossierId={dossier.id} productName={dossier.productName} showOpen={false} />
          </div>
          <div className="mt-1.5 flex gap-1.5 text-xs font-medium">
            <span className="rounded bg-brand-soft px-1.5 py-0.5 text-brand-text">{dossier.format}</span>
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-700">India · {dossier.targetAuthority}</span>
          </div>
          <div
            role="progressbar"
            aria-label="Documents drafted"
            aria-valuemin={0}
            aria-valuemax={progress.total}
            aria-valuenow={progress.drafted}
            className="mt-4 h-1.5 overflow-hidden rounded-full bg-slate-200"
          >
            <div
              className="h-full rounded-full bg-brand"
              style={{ width: `${progress.total ? (progress.drafted / progress.total) * 100 : 0}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-muted">
            {progress.drafted} of {progress.total} documents drafted
          </p>
        </div>

        <SectionTree dossierId={dossier.id} sections={sections} selectedSectionId={selectedSectionId} />

        <div className="flex gap-4 border-t border-hairline px-4 py-2.5 text-xs text-muted">
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-brand" /> Drafted
          </span>
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="h-2 w-2 rounded-full border border-slate-400" /> Empty
          </span>
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="text-[0.625rem] font-semibold">PDF</span> Upload
          </span>
        </div>
      </aside>

      {document?.source === "draft" ? (
        <DocumentPane key={document.id} document={document} onStatusChange={onStatusChange} pdfEnabled={pdfEnabled} />
      ) : document?.pdf ? (
        <PdfPane key={`${document.id}-${document.pdf.viewUrl}`} document={{ ...document, pdf: document.pdf }} pdfEnabled={pdfEnabled} />
      ) : (
        <EmptySectionPane
          key={selected?.id ?? "none"}
          section={selected && selected.kind !== "group" ? { id: selected.id, label: sectionLabel(selected) } : null}
          pdfMissing={document !== null}
          pdfEnabled={pdfEnabled}
        />
      )}
    </div>
    </WorkspaceUiContext.Provider>
  );
}

export function sectionLabel(section: Pick<WorkspaceSection, "code" | "title" | "parentId" | "module">): string {
  return section.parentId === null ? `Module ${section.module} · ${section.title}` : `${section.code} ${section.title}`;
}
