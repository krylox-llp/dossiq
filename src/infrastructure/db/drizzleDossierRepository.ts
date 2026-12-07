import { and, count, desc, eq, inArray } from "drizzle-orm";
import { LibraryVersionNotInSandboxError } from "@/application/errors";
import type { DossierRepository, DossierSummary } from "@/application/ports";
import { emptyDocumentCountByStatus } from "@/domain/document";
import type { NewDossierInputs } from "@/domain/dossier";
import { asDossierId, type DossierId, type SandboxId, type SectionKey } from "@/domain/ids";
import type { PlannedDocument, TemplateStructurePlan } from "@/domain/templateStructure/plan";
import type { Database, Transaction } from "./client";
import { documents, dossiers, libraryDocumentVersions, sections } from "./schema";

type DocumentRow = typeof documents.$inferInsert;

function documentRow(sandboxId: SandboxId, sectionId: string, position: number, document: PlannedDocument): DocumentRow {
  const base = {
    id: crypto.randomUUID(),
    sandboxId,
    sectionId,
    position,
    title: document.title,
    status: document.status,
  };
  switch (document.kind) {
    case "draft":
      return { ...base, kind: document.kind, draftContent: document.content };
    case "library_link":
      return { ...base, kind: document.kind, libraryDocumentVersionId: document.libraryDocumentVersionId };
  }
}

export class DrizzleDossierRepository implements DossierRepository {
  constructor(private readonly db: Database) {}

  async create(
    sandboxId: SandboxId,
    inputs: NewDossierInputs,
    plan: TemplateStructurePlan,
  ): Promise<{ dossierId: DossierId }> {
    return this.db.transaction(async (tx) => {
      await this.assertLibraryVersionsBelongToSandbox(tx, sandboxId, plan);

      const [dossier] = await tx
        .insert(dossiers)
        .values({
          sandboxId,
          productName: inputs.product.name,
          dosageForm: inputs.product.dosageForm,
          strengths: [...inputs.product.strengths],
          drugSubstances: [...inputs.drugSubstances],
          applicant: inputs.applicant,
          manufacturingSite: inputs.manufacturingSite,
          targetAuthority: inputs.targetAuthority,
          applicationType: inputs.applicationType,
          format: inputs.format,
        })
        .returning({ id: dossiers.id });

      const sectionIds = new Map(plan.sections.map((section) => [section.key, crypto.randomUUID()]));
      const idFor = (key: SectionKey) => {
        const id = sectionIds.get(key);
        if (!id) throw new Error(`Plan references unknown Section key ${key}`);
        return id;
      };

      await tx.insert(sections).values(
        plan.sections.map((section) => ({
          id: idFor(section.key),
          sandboxId,
          dossierId: dossier.id,
          parentId: section.parentKey === null ? null : idFor(section.parentKey),
          code: section.code,
          title: section.title,
          position: section.position,
          required: section.required,
        })),
      );

      const documentRows = plan.sections.flatMap((section) =>
        section.documents.map((document, position) => documentRow(sandboxId, idFor(section.key), position, document)),
      );
      if (documentRows.length > 0) await tx.insert(documents).values(documentRows);

      return { dossierId: asDossierId(dossier.id) };
    });
  }

  async listSummaries(sandboxId: SandboxId): Promise<DossierSummary[]> {
    const [dossierRows, sectionCounts, statusCounts] = await Promise.all([
      this.db.select().from(dossiers).where(eq(dossiers.sandboxId, sandboxId)).orderBy(desc(dossiers.createdAt)),
      this.db
        .select({ dossierId: sections.dossierId, count: count() })
        .from(sections)
        .where(eq(sections.sandboxId, sandboxId))
        .groupBy(sections.dossierId),
      this.db
        .select({ dossierId: sections.dossierId, status: documents.status, count: count() })
        .from(documents)
        .innerJoin(sections, eq(documents.sectionId, sections.id))
        .where(and(eq(documents.sandboxId, sandboxId), eq(sections.sandboxId, sandboxId)))
        .groupBy(sections.dossierId, documents.status),
    ]);

    const sectionCountByDossier = new Map(sectionCounts.map((row) => [row.dossierId, row.count]));
    return dossierRows.map((dossier) => {
      const documentCountByStatus = emptyDocumentCountByStatus();
      for (const row of statusCounts) if (row.dossierId === dossier.id) documentCountByStatus[row.status] = row.count;
      return {
        id: asDossierId(dossier.id),
        productName: dossier.productName,
        dosageForm: dossier.dosageForm,
        strengths: dossier.strengths,
        targetAuthority: dossier.targetAuthority,
        applicationType: dossier.applicationType,
        format: dossier.format,
        sectionCount: sectionCountByDossier.get(dossier.id) ?? 0,
        documentCountByStatus,
        createdAt: dossier.createdAt,
      };
    });
  }

  /** A Dossier may only link Library Documents from its own sandbox. */
  private async assertLibraryVersionsBelongToSandbox(
    tx: Transaction,
    sandboxId: SandboxId,
    plan: TemplateStructurePlan,
  ): Promise<void> {
    const versionIds = [
      ...new Set(
        plan.sections.flatMap((section) =>
          section.documents.flatMap((document) =>
            document.kind === "library_link" ? [document.libraryDocumentVersionId] : [],
          ),
        ),
      ),
    ];
    if (versionIds.length === 0) return;
    const found = await tx
      .select({ id: libraryDocumentVersions.id })
      .from(libraryDocumentVersions)
      .where(and(eq(libraryDocumentVersions.sandboxId, sandboxId), inArray(libraryDocumentVersions.id, versionIds)));
    const foundIds = new Set(found.map((row) => row.id));
    const missing = versionIds.filter((id) => !foundIds.has(id));
    if (missing.length > 0) throw new LibraryVersionNotInSandboxError(missing);
  }
}
