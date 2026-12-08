/** A flat, hairline-bordered panel for one dashboard block. */
export function Panel({
  title,
  titleId,
  aside,
  children,
}: {
  title: string;
  titleId: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={titleId} className="rounded-lg border border-hairline bg-white">
      <header className="flex h-12 items-center justify-between border-b border-hairline px-4">
        <h2 id={titleId} className="text-sm font-semibold text-ink">
          {title}
        </h2>
        {aside && <span className="text-xs text-muted">{aside}</span>}
      </header>
      {children}
    </section>
  );
}
