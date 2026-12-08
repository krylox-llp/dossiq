"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";
import { deleteDossierPermanently, restoreDossier } from "../dossiers/actions";

/** Restore, or permanently delete after typing the product name in a confirmation dialog. */
export function TrashActions({ dossierId, productName }: { dossierId: string; productName: string }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const inputId = useId();
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const restore = () =>
    startTransition(async () => {
      const result = await restoreDossier(dossierId);
      if (result.ok) router.refresh();
      else setError(result.error);
    });

  const remove = (event: React.FormEvent) => {
    event.preventDefault();
    startTransition(async () => {
      const result = await deleteDossierPermanently(dossierId, typed);
      if (!result.ok) return setError(result.error);
      dialog.current?.close();
      router.refresh();
    });
  };

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={restore}
        disabled={pending}
        className="h-8 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-body hover:bg-slate-50 disabled:opacity-50"
      >
        Restore
      </button>
      <button
        type="button"
        onClick={() => {
          setTyped("");
          setError(null);
          dialog.current?.showModal();
        }}
        className="h-8 rounded-md px-3 text-sm font-medium text-red-700 hover:bg-red-50"
      >
        Delete permanently
      </button>
      {error && !dialog.current?.open && <span role="alert" className="text-xs text-red-700">{error}</span>}

      <dialog
        ref={dialog}
        aria-labelledby={`${inputId}-title`}
        className="m-auto w-full max-w-md rounded-lg border border-hairline bg-white p-0 shadow-xl backdrop:bg-slate-900/40"
      >
        <form onSubmit={remove} className="p-6">
          <h2 id={`${inputId}-title`} className="text-base font-semibold text-ink">
            Delete “{productName}” permanently?
          </h2>
          <p className="mt-2 text-sm text-muted">
            All its sections, written documents and uploaded PDFs will be deleted. This can’t be undone.
          </p>
          <label htmlFor={inputId} className="mt-4 block text-sm font-medium text-ink">
            Type <span className="font-semibold">{productName}</span> to confirm
          </label>
          <input
            id={inputId}
            autoComplete="off"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            className="mt-1.5 block h-9 w-full rounded-md border border-slate-400 px-3 text-sm"
          />
          {error && (
            <p role="alert" className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
              {error}
            </p>
          )}
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" onClick={() => dialog.current?.close()} className="h-9 rounded-md px-3 text-sm font-medium text-muted hover:bg-slate-50 hover:text-ink">
              Cancel
            </button>
            <button
              type="submit"
              disabled={pending || typed.trim() !== productName.trim()}
              className="h-9 rounded-md bg-red-700 px-4 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-50"
            >
              {pending ? "Deleting…" : "Delete permanently"}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
