/**
 * A static rendition of a gap review on the Levonorgestrel demo dossier:
 * findings checked against ICH and the target authority's guidelines, each
 * pointing at the section and the clause it comes from. Illustrative, so
 * hidden from assistive technology.
 */
const FINDINGS = [
  {
    severity: "Gap",
    severityClass: "bg-red-50 text-red-700",
    section: "3.2.P.8.1 Stability summary",
    finding: "Long-term data at 25 °C / 60% RH only. India is climatic Zone IVb: 30 °C / 75% RH is expected.",
    source: "CDSCO · ICH Q1A(R2)",
  },
  {
    severity: "Gap",
    severityClass: "bg-red-50 text-red-700",
    section: "3.2.P.5.5 Characterisation of impurities",
    finding: "Degradation product above the identification threshold has no structure or qualification.",
    source: "ICH Q3B(R2)",
  },
  {
    severity: "Check",
    severityClass: "bg-amber-50 text-amber-800",
    section: "2.3.P.1 vs 3.2.P.1",
    finding: "Tablet weight in the Quality Overall Summary doesn’t match the composition in Module 3.",
    source: "Cross-module · ICH M4Q",
  },
] as const;

export function ReviewPreview() {
  return (
    <div aria-hidden="true" className="relative select-none">
      <div className="overflow-hidden rounded-xl border border-hairline bg-white shadow-[0_0_0_1px_var(--color-hairline),0_24px_60px_-20px_hsla(214,60%,25%,0.35)]">
        <div className="flex items-center justify-between border-b border-hairline px-5 py-3">
          <p className="text-sm font-semibold text-ink">Gap review · Module 3</p>
          <p className="text-xs text-muted">ICH + CDSCO</p>
        </div>

        <div className="grid grid-cols-3 gap-3 border-b border-hairline p-4">
          {[
            { label: "Requirements checked", value: "212" },
            { label: "Gaps", value: "2", valueClass: "text-red-700" },
            { label: "To check", value: "1", valueClass: "text-amber-800" },
          ].map((stat) => (
            <div key={stat.label} className="rounded-lg border border-hairline p-3">
              <p className="text-[0.6875rem] text-muted">{stat.label}</p>
              <p className={`mt-1 text-xl font-semibold ${"valueClass" in stat ? stat.valueClass : "text-ink"}`}>{stat.value}</p>
            </div>
          ))}
        </div>

        <ul className="divide-y divide-hairline">
          {FINDINGS.map((item) => (
            <li key={item.section} className="px-5 py-3.5">
              <div className="flex items-center gap-2">
                <span className={`rounded px-1.5 py-0.5 text-[0.625rem] font-semibold ${item.severityClass}`}>{item.severity}</span>
                <p className="truncate text-[0.8125rem] font-semibold text-ink">{item.section}</p>
              </div>
              <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-body">{item.finding}</p>
              <p className="mt-1 text-[0.6875rem] font-medium text-brand-text">{item.source}</p>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-3 rounded-xl border border-hairline bg-white px-4 py-3 shadow-[0_18px_40px_-12px_hsla(214,60%,25%,0.35)] sm:absolute sm:-right-8 sm:-bottom-7 sm:mt-0">
        <p className="text-[0.8125rem] font-semibold text-ink">Every finding cites its guideline</p>
        <p className="text-[0.6875rem] text-muted">Opens the exact section to fix</p>
      </div>
    </div>
  );
}
