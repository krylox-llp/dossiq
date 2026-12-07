/** The Drafty logo mark and name. */
export function BrandMark({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-neutral-900 font-bold text-white">D</span>
      <span className="text-xl font-semibold">Drafty</span>
    </div>
  );
}
