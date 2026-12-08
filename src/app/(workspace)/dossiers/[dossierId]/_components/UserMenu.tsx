"use client";

import { useEffect, useId, useRef, useState } from "react";
import { signOut } from "@/app/login/actions";
import { initials } from "@/app/(app)/_components/format";

/** Avatar button with the signed-in user's name and Sign out. */
export function UserMenu({ name, email }: { name: string; email: string | null }) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-label={`Account: ${name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((value) => !value)}
        className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-[0.6875rem] font-semibold text-slate-700 hover:bg-slate-300"
      >
        {initials(name)}
      </button>
      {open && (
        <div id={menuId} role="menu" className="absolute top-10 right-0 z-40 w-60 rounded-md border border-hairline bg-white p-1 shadow-lg">
          <div className="border-b border-hairline px-3 py-2">
            <p className="truncate text-sm font-medium text-ink">{name}</p>
            {email && <p className="truncate text-xs text-muted">{email}</p>}
          </div>
          <form action={signOut}>
            <button role="menuitem" type="submit" className="mt-1 w-full rounded px-3 py-2 text-left text-sm text-body hover:bg-slate-100">
              Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
