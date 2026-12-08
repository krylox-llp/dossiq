"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { MAX_PDF_BYTES } from "@/domain/documents/pdf";
import { completePdfUpload, importPdfFromLink, preparePdfUpload } from "../actions";

let browserStorage: Promise<SupabaseClient> | null = null;
/**
 * Uploads go straight from the browser to Storage with a one-time token, so
 * large PDFs don't pass through our server. The client is loaded only when an
 * upload starts.
 */
function storageClient(): Promise<SupabaseClient> {
  browserStorage ??= import("@supabase/supabase-js").then(({ createClient }) =>
    createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    }),
  );
  return browserStorage;
}

type Busy = null | "uploading" | "importing";

/** Add a PDF to a Section: upload a file (drag and drop or browse), or import a copy from a link. */
export function PdfPicker({
  sectionId,
  enabled,
  onCancel,
  title = "Add a PDF",
}: {
  sectionId: string;
  enabled: boolean;
  onCancel?: () => void;
  title?: string;
}) {
  const router = useRouter();
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [url, setUrl] = useState("");

  const upload = async (file: File) => {
    setError(null);
    if (file.type && file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) return setError("Choose a PDF file.");
    if (file.size > MAX_PDF_BYTES) return setError("PDFs can be at most 25 MB.");
    setBusy("uploading");
    try {
      const target = await preparePdfUpload(sectionId, file.size);
      if (!target.ok) return setError(target.error);
      const { error: uploadError } = await (await storageClient()).storage
        .from(target.bucket)
        .uploadToSignedUrl(target.path, target.token, file, { contentType: "application/pdf" });
      if (uploadError) return setError("The upload failed. Check your connection and try again.");
      const done = await completePdfUpload(sectionId, target.path, file.name);
      if (!done.ok) return setError(done.error);
      router.refresh();
    } finally {
      setBusy(null);
      if (input.current) input.current.value = "";
    }
  };

  const importLink = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!url.trim()) return;
    setError(null);
    setBusy("importing");
    try {
      const done = await importPdfFromLink(sectionId, url.trim());
      if (!done.ok) return setError(done.error);
      setUrl("");
      router.refresh();
    } finally {
      setBusy(null);
    }
  };

  if (!enabled) {
    return (
      <div className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-sm text-muted">
        PDF uploads aren’t set up yet: add <code className="text-ink">SUPABASE_SERVICE_ROLE_KEY</code> to the environment.
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-hairline bg-white p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-ink">{title}</h2>
        {onCancel && (
          <button type="button" onClick={onCancel} className="rounded-md px-2 py-1 text-sm text-muted hover:bg-slate-50 hover:text-ink">
            Cancel
          </button>
        )}
      </div>

      <label
        htmlFor={inputId}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          const file = event.dataTransfer.files[0];
          if (file && !busy) void upload(file);
        }}
        className={`mt-3 flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-8 text-center transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand ${
          dragging ? "border-brand bg-brand-soft" : "border-slate-300 hover:border-slate-400"
        } ${busy ? "pointer-events-none opacity-60" : ""}`}
      >
        <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className="text-brand">
          <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" />
          <path d="M14 3v5h5M12 18v-6M9 15l3-3 3 3" />
        </svg>
        <span className="mt-2 text-sm font-medium text-ink">
          {busy === "uploading" ? "Uploading…" : "Drop a PDF here, or click to choose a file"}
        </span>
        <span className="mt-0.5 text-xs text-muted">PDF, up to 25 MB</span>
        <input
          ref={input}
          id={inputId}
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          disabled={busy !== null}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void upload(file);
          }}
        />
      </label>

      <form onSubmit={importLink} className="mt-4">
        <label htmlFor={`${inputId}-url`} className="text-sm font-medium text-ink">
          Or import from a link
        </label>
        <p className="text-xs text-muted">Dossiq keeps a copy, so the dossier doesn’t change if the website does.</p>
        <div className="mt-1.5 flex gap-2">
          <input
            id={`${inputId}-url`}
            type="url"
            inputMode="url"
            placeholder="https://example.com/certificate.pdf"
            value={url}
            disabled={busy !== null}
            onChange={(event) => setUrl(event.target.value)}
            className="h-9 min-w-0 flex-1 rounded-md border border-slate-400 px-3 text-sm placeholder:text-slate-500"
          />
          <button
            type="submit"
            disabled={busy !== null || !url.trim()}
            className="h-9 shrink-0 rounded-md bg-brand px-3 text-sm font-medium text-white hover:bg-brand-hover disabled:opacity-50"
          >
            {busy === "importing" ? "Importing…" : "Import"}
          </button>
        </div>
      </form>

      {error && (
        <p role="alert" className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      )}
    </div>
  );
}
