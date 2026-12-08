"use client";

import { DASHBOARD_PATH } from "@/app/routes";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { restoreDossier } from "../dossiers/actions";

/** Shown after moving a Dossier to the Trash, with an Undo. */
export function TrashedNotice({ dossierId, productName }: { dossierId: string; productName: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const undo = () =>
    startTransition(async () => {
      const result = await restoreDossier(dossierId);
      if (!result.ok) return setError(result.error);
      router.replace(DASHBOARD_PATH);
      router.refresh();
    });

  return (
    <div role="status" className="mt-6 flex flex-wrap items-center gap-3 rounded-lg border border-hairline bg-white px-4 py-3 text-sm">
      <span className="text-body">
        “{productName}” moved to the Trash.
      </span>
      <button type="button" onClick={undo} disabled={pending} className="font-medium text-brand-text hover:underline disabled:opacity-50">
        {pending ? "Restoring…" : "Undo"}
      </button>
      {error && <span className="text-red-700">{error}</span>}
      <button type="button" onClick={() => router.replace(DASHBOARD_PATH)} aria-label="Dismiss" className="ml-auto rounded px-1.5 text-muted hover:text-ink">
        ×
      </button>
    </div>
  );
}
