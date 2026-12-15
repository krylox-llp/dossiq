/**
 * The hero's product preview: a static rendition of a Dossiq dossier overview
 * (from the WHO model dossier demo), with a floating activity notification.
 * Purely illustrative, so it is hidden from assistive technology.
 */
export function HeroPreview() {
  return (
    <div aria-hidden="true" className="relative select-none">
      <div className="rounded-xl border border-hairline bg-white p-4 shadow-[0_0_0_1px_var(--color-hairline),0_24px_60px_-20px_hsla(214,60%,25%,0.35)] sm:p-5">
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "CTD sections", value: "93", note: "Modules 1–5" },
            { label: "Documents done", value: "54", note: "49 PDFs attached" },
            { label: "Needs attention", value: "3", note: "Placeholders to fill" },
          ].map((stat) => (
            <div key={stat.label} className="rounded-lg border border-hairline p-3">
              <p className="text-[0.6875rem] text-muted">{stat.label}</p>
              <p className="mt-1 text-xl font-semibold text-ink">{stat.value}</p>
              <p className="mt-0.5 text-[0.6875rem] text-muted">{stat.note}</p>
            </div>
          ))}
        </div>

        <div className="mt-4 rounded-lg border border-hairline">
          <div className="flex items-center justify-between border-b border-hairline px-4 py-2.5">
            <p className="text-sm font-semibold text-ink">Levonorgestrel Tablets BP 0.75 mg</p>
            <span className="rounded bg-brand-soft px-1.5 py-0.5 text-[0.6875rem] font-semibold text-brand-text">CTD · CDSCO</span>
          </div>
          <ul className="divide-y divide-hairline">
            {[
              { icon: "draft", title: "1.1 Cover letter", chip: "5 placeholders", chipClass: "bg-amber-50 text-amber-800", detail: "Module 1 · written draft", action: "Fill" },
              { icon: "pdf", title: "3.2.P.1 Description and composition", chip: "PDF attached", chipClass: "bg-brand-soft text-brand-text", detail: "Module 3 · 2 pages", action: "View" },
              { icon: "empty", title: "3.2.R.3 Comparative dissolution profile", chip: "Not started", chipClass: "bg-slate-100 text-slate-700", detail: "Module 3 · required", action: "Add PDF" },
            ].map((row) => (
              <li key={row.title} className="flex items-start gap-3 px-4 py-3">
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[0.5625rem] font-bold ${row.icon === "pdf" ? "bg-brand-soft text-brand-text" : row.icon === "draft" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-500"}`}>
                  {row.icon === "pdf" ? "PDF" : row.icon === "draft" ? "Aa" : "—"}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[0.8125rem] font-medium text-ink">{row.title}</p>
                  <span className={`mt-1 inline-block rounded px-1.5 py-0.5 text-[0.625rem] font-semibold ${row.chipClass}`}>{row.chip}</span>
                  <p className="mt-0.5 text-[0.6875rem] text-muted">{row.detail}</p>
                </div>
                <span className="rounded-md bg-slate-100 px-2 py-1 text-[0.6875rem] font-semibold text-brand-text">{row.action}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-3 rounded-xl border border-hairline bg-white p-3.5 shadow-[0_18px_40px_-12px_hsla(214,60%,25%,0.35)] sm:absolute sm:-bottom-8 sm:-left-10 sm:mt-0 sm:w-72">
        <div className="flex gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[0.6875rem] font-bold text-brand-text">PS</span>
          <div className="min-w-0">
            <p className="text-[0.8125rem] font-semibold text-ink">Priya Sharma</p>
            <p className="text-[0.8125rem] text-body">uploaded 3.2.P.8.3 Stability data</p>
            <p className="mt-0.5 text-[0.6875rem] text-muted">Recorded in activity · just now</p>
          </div>
        </div>
      </div>
    </div>
  );
}
