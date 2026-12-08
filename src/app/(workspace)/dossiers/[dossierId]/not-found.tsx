import { DASHBOARD_PATH } from "@/app/routes";
import Link from "next/link";

export default function DossierNotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas p-6">
      <div className="max-w-sm rounded-lg border border-hairline bg-white p-8 text-center">
        <h1 className="text-base font-semibold text-ink">Dossier not found</h1>
        <p className="mt-1 text-sm text-muted">It may have been deleted, or the link is wrong.</p>
        <Link href={DASHBOARD_PATH} className="mt-6 inline-block text-sm font-medium text-brand-text hover:underline">
          Back to dashboard
        </Link>
      </div>
    </main>
  );
}
