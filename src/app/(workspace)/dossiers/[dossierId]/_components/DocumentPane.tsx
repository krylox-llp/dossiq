"use client";

import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import { TableKit } from "@tiptap/extension-table";
import { CharacterCount } from "@tiptap/extensions";
import StarterKit from "@tiptap/starter-kit";
import { useCallback, useEffect, useRef, useState } from "react";
import { DOCUMENT_STATUS_LABELS, type DocumentStatus } from "@/domain/documentStatus";
import { saveDraft } from "../actions";
import { AssistantPanel } from "./AssistantPanel";
import type { OpenDocument } from "./EditorWorkspace";
import { PdfPicker } from "./PdfPicker";
import { PlaceholderNode } from "./placeholderNode";
import { Toolbar } from "./Toolbar";
import { TopBar } from "./TopBar";

const AUTOSAVE_DELAY_MS = 1200;

type SaveState =
  | { readonly kind: "saved"; readonly at: Date }
  | { readonly kind: "dirty" }
  | { readonly kind: "saving" }
  | { readonly kind: "error"; readonly message: string };

/** The editor's document as a JSON string (see saveDraft for why not the object itself). */
const serialise = (editor: Editor) => JSON.stringify(editor.getJSON());

/** Editor and Assistant for one Document; remounted (by key) when another Document is opened. */
export function DocumentPane({
  document,
  onStatusChange,
  pdfEnabled,
}: {
  document: OpenDocument;
  onStatusChange: (documentId: string, status: DocumentStatus) => void;
  pdfEnabled: boolean;
}) {
  const [addingPdf, setAddingPdf] = useState(false);
  const [status, setStatus] = useState<DocumentStatus>(document.status);
  const [saveState, setSaveState] = useState<SaveState>({ kind: "saved", at: new Date(document.updatedAt) });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saving = useRef<Promise<void> | null>(null);
  const saveRef = useRef<() => Promise<void>>(async () => {});
  const locked = status === "in_review";

  const editor = useEditor({
    immediatelyRender: false,
    editable: !locked,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false, autolink: true } }),
      TableKit.configure({ table: { resizable: false } }),
      CharacterCount,
      PlaceholderNode,
    ],
    content: document.content as object,
    editorProps: {
      attributes: { "aria-label": `${document.sectionCode} ${document.sectionTitle}`, class: "focus:outline-none" },
    },
    onUpdate: () => {
      setSaveState({ kind: "dirty" });
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => void saveRef.current(), AUTOSAVE_DELAY_MS);
    },
  });

  const save = useCallback(async () => {
    if (!editor) return;
    if (timer.current) clearTimeout(timer.current);
    await saving.current; // one save at a time, in order
    const run = (async () => {
      setSaveState({ kind: "saving" });
      const result = await saveDraft(document.id, serialise(editor));
      if (result.ok) {
        setStatus(result.status);
        onStatusChange(document.id, result.status);
        setSaveState((current) => (current.kind === "dirty" ? current : { kind: "saved", at: new Date(result.savedAt) }));
      } else {
        setSaveState({ kind: "error", message: result.error });
      }
    })();
    saving.current = run;
    await run;
  }, [editor, document.id, onStatusChange]);

  useEffect(() => {
    saveRef.current = save;
  }, [save]);

  // Save on Ctrl/Cmd+S; warn before leaving with unsaved changes.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void save();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [save]);

  const unsaved = saveState.kind === "dirty" || saveState.kind === "saving" || saveState.kind === "error";
  useEffect(() => {
    if (!unsaved) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [unsaved]);

  // Flush a pending autosave when switching Documents.
  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current);
        if (editor) void saveDraft(document.id, serialise(editor));
      }
    },
    [editor, document.id],
  );

  const words = useWordCount(editor);

  return (
    <>
      <TopBar hasAssistant>
        <span role="status" aria-live="polite" className={`hidden text-sm sm:inline ${saveState.kind === "error" ? "text-red-700" : "text-muted"}`}>
          {saveLabel(saveState)}
        </span>
        {!locked && (
          <button
            type="button"
            aria-expanded={addingPdf}
            onClick={() => setAddingPdf((open) => !open)}
            aria-label="Use a PDF"
            title="Use a PDF instead of writing"
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 text-sm font-medium text-body hover:bg-slate-50"
          >
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" />
              <path d="M14 3v5h5M12 18v-6M9 15l3-3 3 3" />
            </svg>
            <span className="hidden md:inline">Use a PDF</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => void save()}
          disabled={locked || saveState.kind === "saving"}
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-body hover:bg-slate-50 disabled:opacity-60"
        >
          Save
        </button>
      </TopBar>

      <main className="flex min-h-0 flex-col [grid-area:main]">
        {addingPdf && (
          <div className="border-b border-hairline bg-canvas p-4">
            <PdfPicker
              sectionId={document.sectionId}
              enabled={pdfEnabled}
              title="Use a PDF for this section (your written draft is kept)"
              onCancel={() => setAddingPdf(false)}
            />
          </div>
        )}
        <Toolbar editor={editor} disabled={locked} words={words ?? 0} />
        <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
          <article className="mx-auto min-h-full max-w-6xl rounded-lg border border-hairline bg-white px-6 py-8 sm:px-10 sm:py-10">
            <span className="rounded bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand-text">{document.sectionCode}</span>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight text-ink">{document.sectionTitle}</h1>
            <p className="mt-1 text-sm text-muted">
              {DOCUMENT_STATUS_LABELS[status]}
              {locked && " · locked while in review"}
            </p>
            <div className="dossiq-editor mt-6">
              <EditorContent editor={editor} />
            </div>
          </article>
        </div>
      </main>

      <AssistantPanel documentId={document.id} sectionCode={document.sectionCode} editor={editor} disabled={locked} />
    </>
  );
}

function saveLabel(state: SaveState): string {
  switch (state.kind) {
    case "saved":
      return `Saved ${state.at.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}`;
    case "dirty":
      return "Unsaved changes";
    case "saving":
      return "Saving…";
    case "error":
      return state.message;
  }
}

/** Word count, available as soon as the editor is ready (not only after the first edit) and kept current. */
function useWordCount(editor: Editor | null): number {
  const [words, setWords] = useState(0);
  useEffect(() => {
    if (!editor) return;
    const count = () => setWords(editor.storage.characterCount.words());
    count();
    editor.on("update", count);
    return () => {
      editor.off("update", count);
    };
  }, [editor]);
  return words;
}
