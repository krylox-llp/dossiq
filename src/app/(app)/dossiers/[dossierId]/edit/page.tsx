import { DASHBOARD_PATH } from "@/app/routes";
import Link from "next/link";
import { notFound } from "next/navigation";
import { NotFoundError } from "@/application/dossiers";
import { container, DEMO_ORGANISATION } from "@/infrastructure/container";
import { NewDossierWizard } from "../../new/NewDossierWizard";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit dossier details" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditDossierPage({ params }: { params: Promise<{ dossierId: string }> }) {
  const { dossierId } = await params;
  if (!UUID.test(dossierId)) notFound();
  let initial;
  try {
    initial = await container().dossierAdmin.forEdit(DEMO_ORGANISATION.id, dossierId);
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-8 sm:py-8">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <Link href={DASHBOARD_PATH} className="hover:text-ink hover:underline">
          Dashboard
        </Link>{" "}
        /{" "}
        <Link href={`/dossiers/${dossierId}`} className="hover:text-ink hover:underline">
          {initial.inputs.product.name}
        </Link>{" "}
        / Edit details
      </nav>
      <h1 className="mt-2 text-xl font-semibold text-ink">Edit dossier details</h1>
      <p className="mt-0.5 text-sm text-muted">
        Changes to strengths, drug substances or application type add or remove CTD sections. You’ll see exactly what changes before saving.
      </p>
      <div className="mt-6">
        <NewDossierWizard mode="edit" dossierId={dossierId} initial={initial} />
      </div>
    </main>
  );
}
