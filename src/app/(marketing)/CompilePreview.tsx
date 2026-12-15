/**
 * A static rendition of compiling a dossier for export: pick the target
 * region, and Dossiq assembles the package in that region's format.
 * Illustrative, so hidden from assistive technology.
 */
const REGIONS = [
  { name: "India · CDSCO", format: "CTD PDF set for SUGAM", selected: true },
  { name: "US FDA", format: "eCTD · US Module 1", selected: false },
  { name: "EU EMA", format: "eCTD · EU Module 1", selected: false },
  { name: "WHO PQ", format: "eCTD or CTD PDF", selected: false },
] as const;

const PACKAGE = [
  { path: "m1-administrative/", note: "Regional forms, cover letter" },
  { path: "m2-summaries/", note: "QOS, overviews" },
  { path: "m3-quality/", note: "3.2.S × 1 · 3.2.P × 1" },
  { path: "m4-nonclinical/", note: "Not applicable · justified" },
  { path: "m5-clinical/", note: "BE study report" },
] as const;

export function CompilePreview() {
  return (
    <div aria-hidden="true" className="relative select-none">
      <div className="overflow-hidden rounded-xl border border-hairline bg-white shadow-[0_0_0_1px_var(--color-hairline),0_24px_60px_-20px_hsla(214,60%,25%,0.35)]">
        <div className="flex items-center justify-between border-b border-hairline px-5 py-3">
          <p className="text-sm font-semibold text-ink">Compile and export</p>
          <p className="text-xs text-muted">Levonorgestrel Tablets BP 0.75 mg</p>
        </div>

        <div className="p-5">
          <p className="text-[0.6875rem] font-semibold uppercase tracking-wide text-muted">Target region</p>
          <ul className="mt-2 grid grid-cols-2 gap-2">
            {REGIONS.map((region) => (
              <li
                key={region.name}
                className={`rounded-lg border px-3 py-2.5 ${region.selected ? "border-brand bg-brand-soft/60" : "border-hairline"}`}
              >
                <p className={`text-[0.8125rem] font-semibold ${region.selected ? "text-brand-text" : "text-ink"}`}>{region.name}</p>
                <p className="mt-0.5 text-[0.6875rem] text-muted">{region.format}</p>
              </li>
            ))}
          </ul>

          <p className="mt-5 text-[0.6875rem] font-semibold uppercase tracking-wide text-muted">Package</p>
          <ul className="mt-2 divide-y divide-hairline rounded-lg border border-hairline">
            {PACKAGE.map((folder) => (
              <li key={folder.path} className="flex items-center justify-between gap-3 px-3 py-2">
                <span className="font-mono text-[0.75rem] text-ink">{folder.path}</span>
                <span className="truncate text-[0.6875rem] text-muted">{folder.note}</span>
              </li>
            ))}
          </ul>

          <div className="mt-5 flex justify-end gap-2 sm:mb-8">
            <span className="rounded-md bg-brand px-3 py-1.5 text-xs font-semibold text-white">Compile package</span>
            <span className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-body">Export Word</span>
            <span className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-body">Export PDF</span>
          </div>
        </div>
      </div>

      <div className="mt-3 rounded-xl border border-hairline bg-white px-4 py-3 shadow-[0_18px_40px_-12px_hsla(214,60%,25%,0.35)] sm:absolute sm:-bottom-7 sm:-left-8 sm:mt-0">
        <p className="text-[0.8125rem] font-semibold text-ink">Bookmarked, hyperlinked, paginated</p>
        <p className="text-[0.6875rem] text-muted">Folder structure and naming per region</p>
      </div>
    </div>
  );
}
