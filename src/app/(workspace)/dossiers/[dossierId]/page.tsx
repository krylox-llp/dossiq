import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { NotFoundError } from "@/application/dossiers";
import { firstDraftSection } from "@/domain/workspace/workspace";
import { requireMemberPage } from "@/infrastructure/auth/membership";
import { currentUser } from "@/infrastructure/auth/serverAuth";
import { container, DEMO_ORGANISATION } from "@/infrastructure/container";
import { EditorWorkspace, type OpenDocument } from "./_components/EditorWorkspace";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Params = Promise<{ dossierId: string }>;
type Search = Promise<{ section?: string; document?: string }>;

/** The workspace for this request (shared by the page and its metadata). */
const loadWorkspace = cache(async (dossierId: string) => {
  if (!UUID.test(dossierId)) return null;
  try {
    return await container().openWorkspace.execute(DEMO_ORGANISATION.id, dossierId);
  } catch (error) {
    if (error instanceof NotFoundError) return null;
    throw error;
  }
});

/** `?section=` opens a Section; `?document=` (links from the dashboard) opens the Section holding that Document. */
function selectSection(workspace: NonNullable<Awaited<ReturnType<typeof loadWorkspace>>>, section?: string, document?: string) {
  return (
    workspace.sections.find((candidate) => candidate.kind !== "group" && (candidate.id === section || (document && candidate.document?.id === document))) ??
    firstDraftSection(workspace.sections)
  );
}

export async function generateMetadata({ params, searchParams }: { params: Params; searchParams: Search }): Promise<Metadata> {
  const [{ dossierId }, { section, document }] = await Promise.all([params, searchParams]);
  const workspace = await loadWorkspace(dossierId);
  if (!workspace) return { title: "Dossier not found" };
  const selected = selectSection(workspace, section, document);
  return { title: selected ? `${selected.code} ${selected.title} · ${workspace.dossier.productName}` : workspace.dossier.productName };
}

export default async function DossierWorkspacePage({ params, searchParams }: { params: Params; searchParams: Search }) {
  await requireMemberPage();
  const [{ dossierId }, { section: requestedSection, document: requestedDocument }, user] = await Promise.all([params, searchParams, currentUser()]);
  const workspace = await loadWorkspace(dossierId);
  if (!workspace) notFound();

  const { openWorkspace, pdfDocuments } = container();
  const selected = selectSection(workspace, requestedSection, requestedDocument);

  let document: OpenDocument | null = null;
  if (selected?.document) {
    const loaded = await openWorkspace.document(DEMO_ORGANISATION.id, selected.document.id);
    const links = loaded.source !== "draft" && pdfDocuments ? await pdfDocuments.viewLinks(DEMO_ORGANISATION.id, loaded.id) : null;
    document = {
      id: loaded.id,
      sectionId: loaded.sectionId,
      sectionKind: loaded.sectionKind,
      sectionCode: loaded.sectionCode,
      sectionTitle: loaded.sectionTitle,
      status: loaded.status,
      source: loaded.source,
      content: loaded.content,
      pdf:
        loaded.pdf && links
          ? {
              fileName: loaded.pdf.fileName,
              sourceUrl: loaded.pdf.sourceUrl,
              sizeBytes: loaded.pdf.sizeBytes,
              viewUrl: links.view,
              downloadUrl: links.download,
            }
          : null,
      updatedAt: loaded.updatedAt.toISOString(),
    };
  }

  return (
    <EditorWorkspace
      dossier={workspace.dossier}
      sections={workspace.sections}
      selectedSectionId={selected?.id ?? null}
      document={document}
      pdfEnabled={pdfDocuments !== null}
      user={{ name: user?.name ?? user?.email ?? "Signed in", email: user?.email ?? null }}
    />
  );
}
