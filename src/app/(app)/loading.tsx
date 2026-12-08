/** Skeleton shown while the dashboard loads. */
export default function DashboardLoading() {
  const block = "rounded-lg border border-hairline bg-white motion-safe:animate-pulse";
  return (
    <main aria-busy="true" className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-8">
      <span className="sr-only">Loading dashboard…</span>
      <div className="h-11 w-56 rounded-md bg-slate-200/60 motion-safe:animate-pulse" />
      <div className={`mt-6 h-20 ${block}`} />
      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className={`h-80 ${block}`} />
        <div className={`h-80 ${block}`} />
      </div>
    </main>
  );
}
