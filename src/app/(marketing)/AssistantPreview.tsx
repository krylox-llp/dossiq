/**
 * A static rendition of the Assistant pane: a prompt and the reply the
 * Assistant actually gives for it on the Levonorgestrel demo dossier, with
 * its placeholders highlighted. Illustrative, so hidden from assistive tech.
 */
const REPLY: readonly (string | { readonly placeholder: string })[] = [
  "Stability studies on ",
  { placeholder: "n" },
  " batches of Levonorgestrel Tablets BP 0.75 mg were conducted under long-term (",
  { placeholder: "25 °C / 60% RH" },
  ") and accelerated (",
  { placeholder: "40 °C / 75% RH" },
  ") conditions in accordance with ICH Q1A(R2). Based on the data, a shelf life of ",
  { placeholder: "n" },
  " months is proposed when stored ",
  { placeholder: "storage condition" },
  ".",
];

export function AssistantPreview() {
  return (
    <div aria-hidden="true" className="relative select-none">
      <div className="overflow-hidden rounded-xl border border-hairline bg-white shadow-[0_0_0_1px_var(--color-hairline),0_24px_60px_-20px_hsla(214,60%,25%,0.35)]">
        <div className="flex items-center justify-between border-b border-hairline px-5 py-3">
          <p className="flex items-center gap-2 text-sm font-semibold text-ink">
            <SparkleIcon />
            Assistant
          </p>
          <p className="text-xs text-muted">Writes into 3.2.P.8.1</p>
        </div>

        <div className="space-y-4 p-5">
          <p className="ml-10 rounded-lg bg-slate-100 px-3.5 py-2.5 text-sm text-ink">Summarise the stability data for this section</p>

          <div className="rounded-lg border border-hairline">
            <p className="px-4 py-3.5 text-sm leading-relaxed text-body">
              {REPLY.map((part, index) =>
                typeof part === "string" ? (
                  <span key={index}>{part}</span>
                ) : (
                  <span key={index} className="rounded bg-[#fff4d6] px-0.5 text-[#7a4a00]">
                    [{part.placeholder}]
                  </span>
                ),
              )}
            </p>
            <div className="flex gap-2 border-t border-hairline px-4 py-2.5">
              <span className="rounded-md bg-brand px-3 py-1.5 text-xs font-semibold text-white">Insert into doc</span>
              <span className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-body">Replace doc</span>
            </div>
          </div>

          <div className="flex items-end gap-2">
            <div className="flex-1 rounded-md border border-slate-300 px-3 py-2.5 text-sm text-slate-500">Ask the Assistant to draft, rewrite or expand this section…</div>
            <span className="flex h-10 w-10 items-center justify-center rounded-md bg-brand text-white">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m22 2-7 20-4-9-9-4Z" />
                <path d="M22 2 11 13" />
              </svg>
            </span>
          </div>
        </div>
      </div>

      <div className="mt-3 rounded-xl border border-hairline bg-white px-4 py-3 shadow-[0_18px_40px_-12px_hsla(214,60%,25%,0.35)] sm:absolute sm:-right-8 sm:-bottom-7 sm:mt-0">
        <p className="text-[0.8125rem] font-semibold text-ink">5 placeholders to confirm</p>
        <p className="text-[0.6875rem] text-muted">Facts only your team can supply stay highlighted</p>
      </div>
    </div>
  );
}

function SparkleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-brand">
      <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9Z" />
    </svg>
  );
}
