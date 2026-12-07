"use client";

import { useActionState } from "react";
import { submitPasscode, type PasscodeFormState } from "./actions";

const INITIAL_STATE: PasscodeFormState = { error: null };

export function PasscodeForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(submitPasscode, INITIAL_STATE);
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="next" value={next} />
      <label htmlFor="passcode" className="text-sm font-medium">
        Passcode
      </label>
      <input
        id="passcode"
        name="passcode"
        type="password"
        required
        autoFocus
        className="rounded-lg border border-neutral-300 bg-white px-3 py-2 outline-none focus:border-indigo-500"
      />
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-neutral-900 px-4 py-2 font-medium text-white disabled:opacity-60"
      >
        {pending ? "Checking…" : "Enter demo"}
      </button>
    </form>
  );
}
