import { and, desc, eq, inArray, sql } from "drizzle-orm";
import type { DossierRepository, DossierSummary } from "@/application/ports";
import type { ApplicationType, Format, NewDossierInputs, TargetAuthority } from "@/domain/dossier";
import type { PlannedDocument, TemplateStructurePlan } from "@/domain/templateStructure/plan";
import type { Database } from "./client";
import { documents, dossiers, libraryDocumentVersions, sections } from "./schema";

type DocumentRow = typeof documents.$inferInsert;

function documentRow(
  sandboxId: string,
  sectionId: string,
  position: number,
  document: PlannedDocument,
): DocumentRow {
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
      return { ...base, kind: "draft", draftContent: document.content };
    case "library_link":
      return { ...base, kind: "library_link", libraryDocumentVersionId: document.libraryDocumentVersionId };
  }
}

export class DrizzleDossierRepository implements DossierRepository {
  constructor(private readonly db: Database) {}

  async create(sandboxId: string, inputs: NewDossierInputs, plan: TemplateStructurePlan): Promise<{ dossierId: string }> {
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
      const idFor = (key: string) => {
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

      return { dossierId: dossier.id };
    });
  }

  async listSummaries(sandboxId: string): Promise<DossierSummary[]> {
    const sectionCount = this.db
      .select({ dossierId: sections.dossierId, count: sql<number>`count(*)::int`.as("section_count") })
      .from(sections)
      .where(eq(sections.sandboxId, sandboxId))
      .groupBy(sections.dossierId)
      .as("section_counts");

    const documentCount = this.db
      .select({
        dossierId: sections.dossierId,
        total: sql<number>`count(*)::int`.as("document_total"),
        drafted: sql<number>`(count(*) filter (where ${documents.status} <> 'empty'))::int`.as("document_drafted"),
      })
      .from(documents)
      .innerJoin(sections, eq(documents.sectionId, sections.id))
      .where(eq(documents.sandboxId, sandboxId))
      .groupBy(sections.dossierId)
      .as("document_counts");

    const rows = await this.db
      .select({
        dossier: dossiers,
        sectionCount: sectionCount.count,
        documentCount: documentCount.total,
        draftedDocumentCount: documentCount.drafted,
      })
      .from(dossiers)
      .leftJoin(sectionCount, eq(sectionCount.dossierId, dossiers.id))
      .leftJoin(documentCount, eq(documentCount.dossierId, dossiers.id))
      .where(eq(dossiers.sandboxId, sandboxId))
      .orderBy(desc(dossiers.createdAt));

    return rows.map(({ dossier, sectionCount, documentCount, draftedDocumentCount }) => ({
      id: dossier.id,
      productName: dossier.productName,
      dosageForm: dossier.dosageForm,
      strengths: dossier.strengths,
      targetAuthority: dossier.targetAuthority as TargetAuthority,
      applicationType: dossier.applicationType as ApplicationType,
      format: dossier.format as Format,
      sectionCount: sectionCount ?? 0,
      documentCount: documentCount ?? 0,
      draftedDocumentCount: draftedDocumentCount ?? 0,
      createdAt: dossier.createdAt,
    }));
  }

  /** A Dossier may only link Library Documents from its own sandbox. */
  private async assertLibraryVersionsBelongToSandbox(
    tx: Parameters<Parameters<Database["transaction"]>[0]>[0],
    sandboxId: string,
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
    if (found.length !== versionIds.length) {
      throw new Error("Plan links Library Document versions that are not in this sandbox");
    }
  }
}
