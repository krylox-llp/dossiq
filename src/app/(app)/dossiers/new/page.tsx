import { DASHBOARD_PATH } from "@/app/routes";
import Link from "next/link";
import { NewDossierWizard } from "./NewDossierWizard";

export const metadata = { title: "New dossier" };

export default function NewDossierPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-8 sm:py-8">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <Link href={DASHBOARD_PATH} className="hover:text-ink hover:underline">
          Dashboard
        </Link>{" "}
        / New dossier
      </nav>
      <h1 className="mt-2 text-xl font-semibold text-ink">New dossier</h1>
      <p className="mt-0.5 text-sm text-muted">Answer a few questions and Dossiq lays out the CTD structure for you.</p>
      <div className="mt-6">
        <NewDossierWizard />
      </div>
    </main>
  );
}
