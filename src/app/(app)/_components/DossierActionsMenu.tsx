"use client";

import { DASHBOARD_PATH } from "@/app/routes";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { trashDossier } from "@/app/(app)/dossiers/actions";

/** The ⋯ menu for a Dossier: open, edit its details, or move it to the Trash. */
export function DossierActionsMenu({
  dossierId,
  productName,
  showOpen = true,
  align = "right",
}: {
  dossierId: string;
  productName: string;
  showOpen?: boolean;
  align?: "left" | "right";
}) {
  const router = useRouter();
  const menuId = useId();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent) {
        if (event.key === "Escape") {
          setOpen(false);
          button.current?.focus();
        }
        return;
      }
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    root.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  const moveToTrash = () =>
    startTransition(async () => {
      setError(null);
      const result = await trashDossier(dossierId);
      if (!result.ok) return setError(result.error);
      setOpen(false);
      router.push(`${DASHBOARD_PATH}?trashed=${dossierId}&name=${encodeURIComponent(productName)}`);
      router.refresh();
    });

  const item = "flex w-full items-center rounded px-3 py-2 text-left text-sm text-body hover:bg-slate-100 focus-visible:bg-slate-100";

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        aria-label={`Actions for ${productName}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((value) => !value)}
        className="flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-slate-100 hover:text-ink"
      >
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
          <circle cx="5" cy="12" r="1.75" />
          <circle cx="12" cy="12" r="1.75" />
          <circle cx="19" cy="12" r="1.75" />
        </svg>
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={`Actions for ${productName}`}
          onKeyDown={(event) => {
            if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
            event.preventDefault();
            const items = [...(root.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])];
            const index = items.indexOf(document.activeElement as HTMLElement);
            items[(index + (event.key === "ArrowDown" ? 1 : items.length - 1)) % items.length]?.focus();
          }}
          className={`absolute top-9 z-20 w-48 rounded-md border border-hairline bg-white p-1 shadow-lg ${align === "right" ? "right-0" : "left-0"}`}
        >
          {showOpen && (
            <Link role="menuitem" href={`/dossiers/${dossierId}`} className={item}>
              Open
            </Link>
          )}
          <Link role="menuitem" href={`/dossiers/${dossierId}/edit`} className={item}>
            Edit details
          </Link>
          <button role="menuitem" type="button" onClick={moveToTrash} disabled={pending} className={`${item} text-red-700 disabled:opacity-50`}>
            {pending ? "Moving…" : "Move to Trash"}
          </button>
          {error && <p className="px-3 py-2 text-xs text-red-700">{error}</p>}
        </div>
      )}
    </div>
  );
}
