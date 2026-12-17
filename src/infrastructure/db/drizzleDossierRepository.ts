import { and, asc, desc, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import type {
  DossierDetails,
  DossierEdit,
  DossierRepository,
  DraftDocument,
  DraftUpdate,
  NewDossierRecord,
  PdfUpdate,
  SectionRef,
  TrashedDossier,
} from "@/application/ports";
import type { DocumentStatus } from "@/domain/documentStatus";
import { countPlaceholders, EMPTY_DRAFT_CONTENT, type EditorDocument } from "@/domain/draftContent";
import type { CtdModule } from "@/domain/dashboard/model";
import type { Workspace } from "@/domain/workspace/workspace";
import type { Database } from "./client";
import { activityEvents, documents, dossiers, sections } from "./schema";

const INSERT_BATCH = 200;

/** Dossiers of the organisation that aren't in the Trash. */
const activeIn = (organisationId: string) => and(eq(dossiers.organisationId, organisationId), isNull(dossiers.deletedAt));
const trashedIn = (organisationId: string) => and(eq(dossiers.organisationId, organisationId), isNotNull(dossiers.deletedAt));

function chunks<T>(items: readonly T[], size: number): T[][] {
  const result: T[][] = [];
  for (let i = 0; i < items.length; i += size) result.push(items.slice(i, i + size));
  return result;
}

export class DrizzleDossierRepository implements DossierRepository {
  constructor(private readonly db: Database) {}

  async create({ organisationId, createdBy, inputs, repeatKeys, sections: classified }: NewDossierRecord): Promise<string> {
    return this.db.transaction(async (tx) => {
      const [dossier] = await tx
        .insert(dossiers)
        .values({
          organisationId,
          createdBy: createdBy.id,
          createdByName: createdBy.name,
          productName: inputs.product.name,
          dosageForm: inputs.product.dosageForm,
          strengths: [...inputs.product.strengths],
          drugSubstances: [...inputs.drugSubstances],
          applicant: inputs.applicant,
          manufacturingSite: inputs.manufacturingSite,
          targetAuthority: inputs.targetAuthority,
          applicationType: inputs.applicationType,
          format: inputs.format,
          repeatKeys: { drugSubstances: [...repeatKeys.drugSubstances], strengths: [...repeatKeys.strengths] },
        })
        .returning({ id: dossiers.id });

      // Plan keys become real ids; parents always precede children in the plan.
      const idByKey = new Map<string, string>();
      const sectionRows = classified.map(({ section, kind, module }) => {
        const id = crypto.randomUUID();
        idByKey.set(section.key, id);
        return {
          id,
          dossierId: dossier.id,
          parentId: section.parentKey ? (idByKey.get(section.parentKey) ?? null) : null,
          code: section.code,
          title: section.title,
          position: section.position,
          required: section.required,
          kind,
          module,
          planKey: section.key,
        };
      });
      for (const batch of chunks(sectionRows, INSERT_BATCH)) await tx.insert(sections).values(batch);

      const documentRows = classified.flatMap(({ section }) =>
        section.documents.flatMap((document) =>
          document.kind === "draft"
            ? [
                {
                  dossierId: dossier.id,
                  sectionId: idByKey.get(section.key)!,
                  title: document.title,
                  status: document.status,
                  content: document.content,
                  unresolvedPlaceholders: countPlaceholders(document.content),
                },
              ]
            : [],
        ),
      );
      for (const batch of chunks(documentRows, INSERT_BATCH)) await tx.insert(documents).values(batch);

      return dossier.id;
    });
  }

  async workspace(organisationId: string, dossierId: string): Promise<Workspace | null> {
    const [dossier] = await this.db
      .select({
        id: dossiers.id,
        productName: dossiers.productName,
        targetAuthority: dossiers.targetAuthority,
        applicationType: dossiers.applicationType,
        format: dossiers.format,
      })
      .from(dossiers)
      .where(and(eq(dossiers.id, dossierId), activeIn(organisationId)));
    if (!dossier) return null;

    const rows = await this.db
      .select({
        id: sections.id,
        parentId: sections.parentId,
        code: sections.code,
        title: sections.title,
        position: sections.position,
        required: sections.required,
        kind: sections.kind,
        module: sections.module,
        documentId: documents.id,
        documentStatus: documents.status,
        documentSource: documents.source,
      })
      .from(sections)
      .leftJoin(documents, eq(documents.sectionId, sections.id))
      .where(eq(sections.dossierId, dossierId))
      .orderBy(asc(sections.position));

    return {
      dossier,
      sections: rows.map(({ documentId, documentStatus, documentSource, module, ...section }) => ({
        ...section,
        module: module as CtdModule,
        document:
          documentId && documentStatus && documentSource ? { id: documentId, status: documentStatus, source: documentSource } : null,
      })),
    };
  }

  async document(organisationId: string, documentId: string): Promise<DraftDocument | null> {
    const [row] = await this.db
      .select({
        id: documents.id,
        dossierId: documents.dossierId,
        sectionId: documents.sectionId,
        sectionCode: sections.code,
        sectionTitle: sections.title,
        sectionKind: sections.kind,
        productName: dossiers.productName,
        title: documents.title,
        status: documents.status,
        source: documents.source,
        content: documents.content,
        pdfStoragePath: documents.pdfStoragePath,
        pdfFileName: documents.pdfFileName,
        pdfSourceUrl: documents.pdfSourceUrl,
        pdfSizeBytes: documents.pdfSizeBytes,
        updatedAt: documents.updatedAt,
      })
      .from(documents)
      .innerJoin(dossiers, eq(dossiers.id, documents.dossierId))
      .innerJoin(sections, eq(sections.id, documents.sectionId))
      .where(and(eq(documents.id, documentId), activeIn(organisationId)));
    if (!row) return null;
    const { pdfStoragePath, pdfFileName, pdfSourceUrl, pdfSizeBytes, ...rest } = row;
    return {
      ...rest,
      content: row.content as EditorDocument,
      pdf:
        pdfStoragePath && pdfFileName && pdfSizeBytes !== null
          ? { storagePath: pdfStoragePath, fileName: pdfFileName, sourceUrl: pdfSourceUrl, sizeBytes: pdfSizeBytes }
          : null,
    };
  }

  async saveDraft(organisationId: string, update: DraftUpdate): Promise<void> {
    await this.db.transaction(async (tx) => {
      const [owned] = await tx
        .select({ dossierId: documents.dossierId })
        .from(documents)
        .innerJoin(dossiers, eq(dossiers.id, documents.dossierId))
        .where(and(eq(documents.id, update.documentId), activeIn(organisationId)));
      if (!owned) throw new Error(`Document ${update.documentId} not found`);

      await tx
        .update(documents)
        .set({
          content: update.content,
          status: update.status,
          unresolvedPlaceholders: update.unresolvedPlaceholders,
          updatedAt: new Date(),
          updatedBy: update.actor.id,
        })
        .where(eq(documents.id, update.documentId));

      if (update.activity) {
        await tx.insert(activityEvents).values({
          dossierId: owned.dossierId,
          documentId: update.documentId,
          actorId: update.actor.id,
          actorName: update.actor.name,
          action: update.activity,
        });
      }
    });
  }

  async section(organisationId: string, sectionId: string): Promise<SectionRef | null> {
    const [row] = await this.db
      .select({
        id: sections.id,
        dossierId: sections.dossierId,
        kind: sections.kind,
        documentId: documents.id,
        documentStatus: documents.status,
      })
      .from(sections)
      .innerJoin(dossiers, eq(dossiers.id, sections.dossierId))
      .leftJoin(documents, eq(documents.sectionId, sections.id))
      .where(and(eq(sections.id, sectionId), activeIn(organisationId)));
    if (!row) return null;
    return {
      id: row.id,
      dossierId: row.dossierId,
      kind: row.kind,
      document: row.documentId && row.documentStatus ? { id: row.documentId, status: row.documentStatus } : null,
    };
  }

  async ensureDocument(organisationId: string, sectionId: string): Promise<{ id: string; status: DocumentStatus }> {
    const [section] = await this.db
      .select({ id: sections.id, dossierId: sections.dossierId, title: sections.title })
      .from(sections)
      .innerJoin(dossiers, eq(dossiers.id, sections.dossierId))
      .where(and(eq(sections.id, sectionId), activeIn(organisationId)));
    if (!section) throw new Error(`Section ${sectionId} not found`);

    // One Document per Section (unique section_id): a concurrent request may create it first.
    await this.db
      .insert(documents)
      .values({ dossierId: section.dossierId, sectionId, title: section.title, status: "empty", content: EMPTY_DRAFT_CONTENT })
      .onConflictDoNothing({ target: documents.sectionId });
    const [document] = await this.db
      .select({ id: documents.id, status: documents.status })
      .from(documents)
      .where(eq(documents.sectionId, sectionId));
    return document;
  }

  async setPdf(organisationId: string, update: PdfUpdate): Promise<void> {
    await this.db.transaction(async (tx) => {
      const dossierId = await this.ownedDossier(tx, organisationId, update.documentId);
      await tx
        .update(documents)
        .set({
          source: update.source,
          pdfStoragePath: update.pdf.storagePath,
          pdfFileName: update.pdf.fileName,
          pdfSourceUrl: update.pdf.sourceUrl,
          pdfSizeBytes: update.pdf.sizeBytes,
          status: update.status,
          updatedAt: new Date(),
          updatedBy: update.actor.id,
        })
        .where(eq(documents.id, update.documentId));
      await tx.insert(activityEvents).values({
        dossierId,
        documentId: update.documentId,
        actorId: update.actor.id,
        actorName: update.actor.name,
        action: update.source === "link" ? "linked" : "uploaded",
      });
    });
  }

  async useDraft(organisationId: string, documentId: string): Promise<void> {
    await this.db.transaction(async (tx) => {
      await this.ownedDossier(tx, organisationId, documentId);
      await tx.update(documents).set({ source: "draft", updatedAt: new Date() }).where(eq(documents.id, documentId));
    });
  }

  async details(organisationId: string, dossierId: string): Promise<DossierDetails | null> {
    const [dossier] = await this.db.select().from(dossiers).where(and(eq(dossiers.id, dossierId), activeIn(organisationId)));
    if (!dossier) return null;
    const rows = await this.db
      .select({
        id: sections.id,
        parentId: sections.parentId,
        position: sections.position,
        planKey: sections.planKey,
        code: sections.code,
        title: sections.title,
        kind: sections.kind,
        documentId: documents.id,
        status: documents.status,
        source: documents.source,
        updatedBy: documents.updatedBy,
      })
      .from(sections)
      .leftJoin(documents, eq(documents.sectionId, sections.id))
      .where(eq(sections.dossierId, dossierId));
    return {
      inputs: {
        product: { name: dossier.productName, dosageForm: dossier.dosageForm, strengths: dossier.strengths },
        drugSubstances: dossier.drugSubstances,
        applicant: dossier.applicant,
        manufacturingSite: dossier.manufacturingSite,
        targetAuthority: dossier.targetAuthority,
        applicationType: dossier.applicationType,
        format: dossier.format,
      },
      repeatKeys: dossier.repeatKeys,
      sections: rows.map(({ documentId, status, source, updatedBy, ...section }) => ({
        ...section,
        document: documentId && status && source ? { id: documentId, status, source, editedByUser: updatedBy !== null } : null,
      })),
    };
  }

  async setPlanKeys(organisationId: string, dossierId: string, keys: ReadonlyMap<string, string>): Promise<void> {
    if (keys.size === 0) return;
    await this.db.transaction(async (tx) => {
      const [owned] = await tx.select({ id: dossiers.id }).from(dossiers).where(and(eq(dossiers.id, dossierId), activeIn(organisationId)));
      if (!owned) throw new Error(`Dossier ${dossierId} not found`);
      const values = sql.join(
        [...keys].map(([id, key]) => sql`(${id}::uuid, ${key})`),
        sql`, `,
      );
      await tx.execute(sql`update ${sections} as s set plan_key = v.key from (values ${values}) as v(id, key)
        where s.id = v.id and s.dossier_id = ${dossierId}`);
    });
  }

  async applyEdit(organisationId: string, dossierId: string, { inputs, repeatKeys, change }: DossierEdit): Promise<void> {
    await this.db.transaction(async (tx) => {
      const [owned] = await tx.select({ id: dossiers.id }).from(dossiers).where(and(eq(dossiers.id, dossierId), activeIn(organisationId)));
      if (!owned) throw new Error(`Dossier ${dossierId} not found`);

      await tx
        .update(dossiers)
        .set({
          productName: inputs.product.name,
          dosageForm: inputs.product.dosageForm,
          strengths: [...inputs.product.strengths],
          drugSubstances: [...inputs.drugSubstances],
          applicant: inputs.applicant,
          manufacturingSite: inputs.manufacturingSite,
          applicationType: inputs.applicationType,
          repeatKeys: { drugSubstances: [...repeatKeys.drugSubstances], strengths: [...repeatKeys.strengths] },
        })
        .where(eq(dossiers.id, dossierId));

      // 1. Remove Sections no longer in the plan (their Documents and sub-Sections cascade).
      const removeIds = change.remove.map((section) => section.sectionId);
      for (let i = 0; i < removeIds.length; i += INSERT_BATCH) {
        await tx.delete(sections).where(and(eq(sections.dossierId, dossierId), inArray(sections.id, removeIds.slice(i, i + INSERT_BATCH))));
      }

      // 2. Add new Sections in plan order, so parents are inserted before their children.
      const idByKey = new Map(change.keep.map((section) => [section.planKey, section.sectionId]));
      const added = change.add.map((section) => ({ ...section, id: crypto.randomUUID() }));
      for (const section of added) idByKey.set(section.planKey, section.id);
      const sectionRows = added.map((section) => ({
        id: section.id,
        dossierId,
        parentId: section.parentKey ? (idByKey.get(section.parentKey) ?? null) : null,
        code: section.code,
        title: section.title,
        position: section.position,
        required: section.required,
        kind: section.kind,
        module: section.module,
        planKey: section.planKey,
      }));
      for (let i = 0; i < sectionRows.length; i += INSERT_BATCH) await tx.insert(sections).values(sectionRows.slice(i, i + INSERT_BATCH));
      const documentRows = added.flatMap((section) =>
        section.draft
          ? [
              {
                dossierId,
                sectionId: section.id,
                title: section.draft.title,
                status: section.draft.status,
                content: section.draft.content,
                unresolvedPlaceholders: countPlaceholders(section.draft.content),
              },
            ]
          : [],
      );
      for (let i = 0; i < documentRows.length; i += INSERT_BATCH) await tx.insert(documents).values(documentRows.slice(i, i + INSERT_BATCH));

      // 3. Retitle / reorder kept Sections in one statement.
      if (change.keep.length > 0) {
        const values = sql.join(
          change.keep.map(
            (section) =>
              sql`(${section.sectionId}::uuid, ${section.parentKey ? (idByKey.get(section.parentKey) ?? null) : null}::uuid, ${section.title}, ${section.position}::int, ${section.required}::boolean)`,
          ),
          sql`, `,
        );
        await tx.execute(sql`update ${sections} as s
          set parent_id = v.parent_id, title = v.title, position = v.position, required = v.required
          from (values ${values}) as v(id, parent_id, title, position, required)
          where s.id = v.id and s.dossier_id = ${dossierId}`);
      }

      // 4. Regenerate Documents nobody has edited, in one statement (guarded again, in case someone edited meanwhile).
      const refreshes = change.keep.flatMap((section) => (section.refresh ? [section.refresh] : []));
      for (let i = 0; i < refreshes.length; i += INSERT_BATCH) {
        const values = sql.join(
          refreshes
            .slice(i, i + INSERT_BATCH)
            .map(
              ({ documentId, draft }) =>
                sql`(${documentId}::uuid, ${draft.title}, ${JSON.stringify(draft.content)}::jsonb, ${draft.status}, ${countPlaceholders(draft.content)}::int)`,
            ),
          sql`, `,
        );
        await tx.execute(sql`update ${documents} as d
          set title = v.title, content = v.content, status = v.status, unresolved_placeholders = v.placeholders
          from (values ${values}) as v(id, title, content, status, placeholders)
          where d.id = v.id and d.dossier_id = ${dossierId} and d.updated_by is null and d.source = 'draft'`);
      }
    });
  }

  async trash(organisationId: string, dossierId: string): Promise<boolean> {
    const rows = await this.db
      .update(dossiers)
      .set({ deletedAt: new Date() })
      .where(and(eq(dossiers.id, dossierId), activeIn(organisationId)))
      .returning({ id: dossiers.id });
    return rows.length > 0;
  }

  async restore(organisationId: string, dossierId: string): Promise<boolean> {
    const rows = await this.db
      .update(dossiers)
      .set({ deletedAt: null })
      .where(and(eq(dossiers.id, dossierId), trashedIn(organisationId)))
      .returning({ id: dossiers.id });
    return rows.length > 0;
  }

  async trashed(organisationId: string): Promise<TrashedDossier[]> {
    const rows = await this.db
      .select({ id: dossiers.id, productName: dossiers.productName, deletedAt: dossiers.deletedAt })
      .from(dossiers)
      .where(trashedIn(organisationId))
      .orderBy(desc(dossiers.deletedAt));
    return rows.map((row) => ({ ...row, deletedAt: row.deletedAt! }));
  }

  async deletePermanently(organisationId: string, dossierId: string): Promise<boolean> {
    const rows = await this.db
      .delete(dossiers)
      .where(and(eq(dossiers.id, dossierId), trashedIn(organisationId)))
      .returning({ id: dossiers.id });
    return rows.length > 0;
  }

  /** The Document's Dossier id, if the Document belongs to the organisation; throws otherwise. */
  private async ownedDossier(tx: Pick<Database, "select">, organisationId: string, documentId: string): Promise<string> {
    const [owned] = await tx
      .select({ dossierId: documents.dossierId })
      .from(documents)
      .innerJoin(dossiers, eq(dossiers.id, documents.dossierId))
      .where(and(eq(documents.id, documentId), activeIn(organisationId)));
    if (!owned) throw new Error(`Document ${documentId} not found`);
    return owned.dossierId;
  }
}
