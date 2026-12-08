"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { DOCUMENT_STATUS_LABELS } from "@/domain/documentStatus";
import { switchToWrittenDraft } from "../actions";
import type { OpenDocument } from "./EditorWorkspace";
import { PdfPicker } from "./PdfPicker";
import { TopBar } from "./TopBar";

function formatSize(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** A Document supplied as a PDF: viewed in the browser's PDF viewer, with replace / download / switch-back actions. */
export function PdfPane({
  document,
  pdfEnabled,
}: {
  document: OpenDocument & { pdf: NonNullable<OpenDocument["pdf"]> };
  pdfEnabled: boolean;
}) {
  const router = useRouter();
  const [replacing, setReplacing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [switching, startSwitch] = useTransition();
  const locked = document.status === "in_review";
  const { pdf } = document;

  const switchToDraft = () =>
    startSwitch(async () => {
      setError(null);
      const result = await switchToWrittenDraft(document.id);
      if (result.ok) router.refresh();
      else setError(result.error);
    });

  const secondary =
    "inline-flex h-9 items-center rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-body hover:bg-slate-50 disabled:opacity-50";

  return (
    <>
      <TopBar>
        {!locked && (
          <button type="button" onClick={() => setReplacing((open) => !open)} className={secondary} aria-expanded={replacing}>
            Replace PDF
          </button>
        )}
        <a href={pdf.downloadUrl} className={`${secondary} hidden sm:inline-flex`}>
          Download
        </a>
        <a href={pdf.viewUrl} target="_blank" rel="noopener noreferrer" className={`${secondary} hidden md:inline-flex`}>
          Open in new tab<span className="sr-only"> (opens a new tab)</span>
        </a>
      </TopBar>

      <main className="flex min-h-0 flex-col [grid-area:main]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-hairline bg-white px-4 py-2.5">
          <span className="rounded bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand-text">{document.sectionCode}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-ink" title={pdf.fileName}>
              {pdf.fileName}
            </p>
            <p className="truncate text-xs text-muted">
              {DOCUMENT_STATUS_LABELS[document.status]} · {formatSize(pdf.sizeBytes)} ·{" "}
              {document.source === "link" && pdf.sourceUrl ? (
                <>
                  Copied from{" "}
                  <a href={pdf.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-brand-text underline">
                    {new URL(pdf.sourceUrl).hostname}
                  </a>
                </>
              ) : (
                "Uploaded"
              )}
            </p>
          </div>
          {!locked && (
            <button type="button" onClick={switchToDraft} disabled={switching} className="text-sm font-medium text-brand-text hover:underline disabled:opacity-50">
              {document.sectionKind === "draft" ? "Switch to written draft" : "Write it instead"}
            </button>
          )}
        </div>

        {(replacing || error) && (
          <div className="border-b border-hairline bg-canvas p-4">
            {error && (
              <p role="alert" className="mb-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
                {error}
              </p>
            )}
            {replacing && <PdfPicker sectionId={document.sectionId} enabled={pdfEnabled} title="Replace with another PDF" onCancel={() => setReplacing(false)} />}
          </div>
        )}

        <div className="min-h-0 flex-1 bg-slate-100">
          <iframe key={pdf.viewUrl} src={pdf.viewUrl} title={`${document.sectionCode} ${document.sectionTitle}: ${pdf.fileName}`} className="h-full w-full border-0" />
        </div>
      </main>

      <aside aria-label="Assistant" className="hidden min-h-0 flex-col border-l border-hairline bg-white p-4 [grid-area:assistant] xl:flex">
        <h2 className="text-sm font-semibold text-ink">Assistant</h2>
        <p className="mt-2 text-sm text-muted">This section uses a PDF. Switch to the written draft to draft or rewrite it with the Assistant.</p>
      </aside>
    </>
  );
}
