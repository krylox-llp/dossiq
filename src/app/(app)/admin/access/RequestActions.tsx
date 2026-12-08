"use client";

import { useState, useTransition } from "react";
import { approveAccessRequest, rejectAccessRequest } from "./actions";

/** Approve (adds the member and emails the invitation) or reject a pending request. */
export function RequestActions({ requestId, name }: { requestId: string; name: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const run = (action: typeof approveAccessRequest) =>
    startTransition(async () => {
      setError(null);
      const result = await action(requestId);
      if (!result.ok) setError(result.error);
    });

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() => run(approveAccessRequest)}
        aria-label={`Approve and invite ${name}`}
        className="h-8 rounded-md bg-brand px-3 text-sm font-medium text-white hover:bg-brand-hover disabled:opacity-50"
      >
        Approve &amp; invite
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => run(rejectAccessRequest)}
        aria-label={`Reject ${name}`}
        className="h-8 rounded-md px-3 text-sm font-medium text-muted hover:bg-slate-100 hover:text-ink disabled:opacity-50"
      >
        Reject
      </button>
      {error && <p role="alert" className="w-full text-right text-xs text-red-700">{error}</p>}
    </div>
  );
}
