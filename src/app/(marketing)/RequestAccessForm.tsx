"use client";

import Link from "next/link";
import { useActionState } from "react";
import { COMPANY_TYPE_LABELS, COMPANY_TYPES } from "@/domain/access/access";
import { requestAccess, type RequestAccessState } from "./actions";

const INITIAL: RequestAccessState = { status: "idle" };
const INPUT = "mt-1.5 block w-full rounded-md border border-slate-400 bg-white px-3 py-2.5 text-[0.9375rem] text-ink placeholder:text-slate-500";

const DETAILS: Record<(typeof COMPANY_TYPES)[number], string> = {
  manufacturer: "We make finished products or APIs",
  consultant: "We prepare dossiers for clients",
  other: "CRO, importer, regulator…",
};

/** The landing page's “Request access” form (Dossiq is invite-only). */
export function RequestAccessForm() {
  const [state, action, pending] = useActionState(requestAccess, INITIAL);
  const errors = state.status === "error" ? state.errors : {};

  if (state.status === "sent") {
    return (
      <div role="status" className="rounded-xl border border-hairline bg-white p-8 text-center">
        <span aria-hidden="true" className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-brand-soft text-brand">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 6 9 17l-5-5" />
          </svg>
        </span>
        {state.alreadyMember ? (
          <>
            <h3 className="mt-4 text-lg font-semibold text-ink">You already have access</h3>
            <p className="mt-1 text-[0.9375rem] text-muted">
              <Link href="/login" className="font-medium text-brand-text hover:underline">
                Sign in with Google
              </Link>{" "}
              to open your workspace.
            </p>
          </>
        ) : (
          <>
            <h3 className="mt-4 text-lg font-semibold text-ink">Request received</h3>
            <p className="mt-1 text-[0.9375rem] text-muted">We’ll review it within one working day and email you an invitation.</p>
          </>
        )}
      </div>
    );
  }

  const field = (name: string) => ({ "aria-invalid": errors[name] ? true : undefined, "aria-describedby": errors[name] ? `${name}-error` : undefined });
  const errorText = (name: string) =>
    errors[name] ? (
      <p id={`${name}-error`} className="mt-1 text-sm text-red-700">
        {errors[name]}
      </p>
    ) : null;

  return (
    <form action={action} noValidate className="rounded-xl border border-hairline bg-white p-6 shadow-[0_0_0_1px_var(--color-hairline),0_24px_60px_-20px_hsla(214,60%,25%,0.25)] sm:p-8">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="ra-name" className="text-sm font-medium text-ink">
            Your name <span className="font-normal text-muted">(required)</span>
          </label>
          <input id="ra-name" name="name" autoComplete="name" required className={INPUT} {...field("name")} />
          {errorText("name")}
        </div>
        <div>
          <label htmlFor="ra-email" className="text-sm font-medium text-ink">
            Work email <span className="font-normal text-muted">(required)</span>
          </label>
          <input id="ra-email" name="email" type="email" autoComplete="email" required className={INPUT} {...field("email")} />
          <p className="mt-1 text-xs text-muted">We’ll send your invitation here. It must be a Google account.</p>
          {errorText("email")}
        </div>
        <div>
          <label htmlFor="ra-company" className="text-sm font-medium text-ink">
            Company <span className="font-normal text-muted">(required)</span>
          </label>
          <input id="ra-company" name="company" autoComplete="organization" required className={INPUT} {...field("company")} />
          {errorText("company")}
        </div>
        <div>
          <label htmlFor="ra-phone" className="text-sm font-medium text-ink">
            Phone <span className="font-normal text-muted">(optional)</span>
          </label>
          <input id="ra-phone" name="phone" type="tel" autoComplete="tel" className={INPUT} />
        </div>
      </div>

      <fieldset className="mt-5" {...field("companyType")}>
        <legend className="text-sm font-medium text-ink">
          Your company is <span className="font-normal text-muted">(required)</span>
        </legend>
        <div className="mt-2 grid gap-3 sm:grid-cols-3">
          {COMPANY_TYPES.map((type) => (
            <label
              key={type}
              className="flex cursor-pointer gap-2.5 rounded-lg border border-slate-300 p-3 hover:border-slate-400 has-checked:border-brand has-checked:bg-brand-soft/50 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand"
            >
              <input type="radio" name="companyType" value={type} className="mt-1 h-4 w-4 accent-brand" />
              <span>
                <span className="block text-sm font-medium text-ink">{COMPANY_TYPE_LABELS[type]}</span>
                <span className="block text-xs text-muted">{DETAILS[type]}</span>
              </span>
            </label>
          ))}
        </div>
        {errorText("companyType")}
      </fieldset>

      <div className="mt-5">
        <label htmlFor="ra-message" className="text-sm font-medium text-ink">
          What are you working on? <span className="font-normal text-muted">(optional)</span>
        </label>
        <textarea id="ra-message" name="message" rows={3} placeholder="e.g. Three generic tablet dossiers for CDSCO this year." className={INPUT} />
      </div>

      {/* Honeypot: people never see or fill this. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="ra-website">Website</label>
        <input id="ra-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      {state.status === "error" && state.message && (
        <p role="alert" className="mt-5 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
          {state.message}
        </p>
      )}

      <div className="mt-6 flex flex-col-reverse gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted">We use these details only to contact you about Dossiq.</p>
        <button type="submit" disabled={pending} className="h-12 shrink-0 rounded-md bg-brand px-6 font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-60">
          {pending ? "Sending…" : "Request access"}
        </button>
      </div>
    </form>
  );
}
