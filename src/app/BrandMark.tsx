/** The Dossiq logo mark and name. */
export function BrandMark({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" className="text-brand">
        <path
          fill="currentColor"
          d="M7 2h7.6c.5 0 1 .2 1.4.6l3.4 3.4c.4.4.6.9.6 1.4V20a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z"
        />
        <path fill="white" d="M11 10.5h2v2.5h2.5v2H13v2.5h-2V15H8.5v-2H11z" />
      </svg>
      <span className="text-lg font-semibold tracking-tight text-ink">Dossiq</span>
    </div>
  );
}
