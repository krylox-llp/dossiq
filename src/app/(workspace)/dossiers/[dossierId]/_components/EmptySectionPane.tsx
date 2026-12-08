"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { writeInstead } from "../actions";
import { PdfPicker } from "./PdfPicker";
import { TopBar } from "./TopBar";

/** A Section with nothing yet (PDF Sections start this way): add a PDF, or write it in the editor. */
export function EmptySectionPane({
  section,
  pdfMissing,
  pdfEnabled,
}: {
  section: { id: string; label: string } | null;
  /** The Document points at a PDF that couldn't be loaded. */
  pdfMissing: boolean;
  pdfEnabled: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const write = () =>
    startTransition(async () => {
      if (!section) return;
      const result = await writeInstead(section.id);
      if (result.ok) router.refresh();
      else setError(result.error);
    });

  return (
    <>
      <TopBar />
      <main className="min-h-0 overflow-y-auto p-4 [grid-area:main] sm:p-8">
        {section ? (
          <div className="mx-auto max-w-xl">
            <h1 className="text-lg font-semibold text-ink">{section.label}</h1>
            <p className="mt-1 text-sm text-muted">
              {pdfMissing
                ? "This section’s PDF couldn’t be loaded. Add it again below."
                : "Supply this section as a PDF (certificates, reports, artwork), or write it in the editor."}
            </p>
            <div className="mt-5">
              <PdfPicker sectionId={section.id} enabled={pdfEnabled} />
            </div>
            <p className="mt-4 text-sm text-muted">
              No PDF?{" "}
              <button type="button" onClick={write} disabled={pending} className="font-medium text-brand-text hover:underline disabled:opacity-50">
                Write it instead
              </button>
            </p>
            {error && (
              <p role="alert" className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
                {error}
              </p>
            )}
          </div>
        ) : (
          <p className="mt-16 text-center text-sm text-muted">Choose a document from the sections on the left.</p>
        )}
      </main>
    </>
  );
}
