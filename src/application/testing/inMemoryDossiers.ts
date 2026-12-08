import type { DocumentStatus } from "@/domain/documentStatus";
import type { SectionKind, Workspace } from "@/domain/workspace/workspace";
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
} from "../ports";

export const TEST_ORG = "org-1";

type StoredDocument = DraftDocument & { organisationId: string };

/** A DossierRepository in memory, for use-case tests. */
export class InMemoryDossiers implements DossierRepository {
  readonly created: NewDossierRecord[] = [];
  readonly saved: DraftUpdate[] = [];
  readonly pdfUpdates: PdfUpdate[] = [];
  readonly documents = new Map<string, StoredDocument>();
  readonly sections = new Map<string, SectionRef & { organisationId: string }>();
  readonly edits: DossierEdit[] = [];
  readonly deletedAt = new Map<string, Date>();
  /** Plan keys saved by setPlanKeys. */
  readonly savedPlanKeys = new Map<string, string>();
  /** Per-section document state for details(), keyed by plan key (default: untouched). */
  readonly work = new Map<string, { status: DocumentStatus; editedByUser: boolean; source?: "draft" | "upload" | "link" }>();
  /** Drop stored plan keys from details(), as for Dossiers created before keys existed. */
  storePlanKeys = true;

  async create(record: NewDossierRecord) {
    this.created.push(record);
    return `dossier-${this.created.length}`;
  }

  async workspace(organisationId: string, dossierId: string): Promise<Workspace | null> {
    if (organisationId !== TEST_ORG || dossierId !== "dossier-1") return null;
    return { dossier: { id: dossierId, productName: "P", targetAuthority: "CDSCO", applicationType: "new_drug", format: "CTD" }, sections: [] };
  }

  async document(organisationId: string, documentId: string) {
    const document = this.documents.get(documentId);
    return document && document.organisationId === organisationId ? document : null;
  }

  async saveDraft(_organisationId: string, update: DraftUpdate) {
    this.saved.push(update);
  }

  async section(organisationId: string, sectionId: string) {
    const section = this.sections.get(sectionId);
    return section && section.organisationId === organisationId ? section : null;
  }

  async ensureDocument(organisationId: string, sectionId: string) {
    const section = await this.section(organisationId, sectionId);
    if (!section) throw new Error("no section");
    if (section.document) return section.document;
    const id = `doc-for-${sectionId}`;
    this.addDocument({ id, sectionId, status: "empty" });
    this.sections.set(sectionId, { ...section, document: { id, status: "empty" } });
    return { id, status: "empty" as const };
  }

  async setPdf(_organisationId: string, update: PdfUpdate) {
    this.pdfUpdates.push(update);
    const document = this.documents.get(update.documentId)!;
    this.documents.set(update.documentId, { ...document, source: update.source, pdf: update.pdf, status: update.status });
  }

  async useDraft(_organisationId: string, documentId: string) {
    const document = this.documents.get(documentId)!;
    this.documents.set(documentId, { ...document, source: "draft" });
  }

  async details(organisationId: string, dossierId: string): Promise<DossierDetails | null> {
    const index = Number(dossierId.replace("dossier-", "")) - 1;
    const record = this.created[index];
    if (!record || record.organisationId !== organisationId || this.deletedAt.has(dossierId)) return null;
    const latest = this.edits.at(-1);
    const ids = new Map(record.sections.map(({ section }, i) => [section.key, `sec-${i}`]));
    return {
      inputs: latest?.inputs ?? record.inputs,
      repeatKeys: latest?.repeatKeys ?? record.repeatKeys,
      sections: record.sections.map(({ section, kind }) => {
        const work = this.work.get(section.key);
        return {
          id: ids.get(section.key)!,
          parentId: section.parentKey ? ids.get(section.parentKey)! : null,
          position: section.position,
          planKey: this.storePlanKeys ? section.key : null,
          code: section.code,
          title: section.title,
          kind,
          document:
            kind === "draft" || work
              ? { id: `doc-${section.key}`, status: work?.status ?? "empty", source: work?.source ?? "draft", editedByUser: work?.editedByUser ?? false }
              : null,
        };
      }),
    };
  }

  async setPlanKeys(_organisationId: string, _dossierId: string, keys: ReadonlyMap<string, string>) {
    for (const [id, key] of keys) this.savedPlanKeys.set(id, key);
  }

  async applyEdit(_organisationId: string, _dossierId: string, edit: DossierEdit) {
    this.edits.push(edit);
  }

  async trash(organisationId: string, dossierId: string) {
    if (!this.created.length || organisationId !== TEST_ORG) return false;
    this.deletedAt.set(dossierId, new Date());
    return true;
  }

  async restore(_organisationId: string, dossierId: string) {
    return this.deletedAt.delete(dossierId);
  }

  async trashed(organisationId: string): Promise<TrashedDossier[]> {
    if (organisationId !== TEST_ORG) return [];
    return [...this.deletedAt].map(([id, deletedAt]) => ({
      id,
      productName: this.created[Number(id.replace("dossier-", "")) - 1].inputs.product.name,
      deletedAt,
    }));
  }

  readonly permanentlyDeleted: string[] = [];
  async deletePermanently(_organisationId: string, dossierId: string) {
    if (!this.deletedAt.has(dossierId)) return false;
    this.deletedAt.delete(dossierId);
    this.permanentlyDeleted.push(dossierId);
    return true;
  }

  /** Test setup: a Section (optionally with a Document) in TEST_ORG. */
  addSection(id: string, kind: SectionKind, document: { id: string; status: DocumentStatus } | null = null) {
    this.sections.set(id, { organisationId: TEST_ORG, id, dossierId: "11111111-1111-4111-8111-111111111111", kind, document });
    if (document) this.addDocument({ ...document, sectionId: id });
  }

  addDocument({ id, sectionId = "s-1", status }: { id: string; sectionId?: string; status: DocumentStatus }) {
    this.documents.set(id, {
      organisationId: TEST_ORG,
      id,
      dossierId: "dossier-1",
      sectionId,
      sectionCode: "3.2.P.1",
      sectionTitle: "Description and composition",
      productName: "Paracetamol 500 mg Tablets",
      sectionKind: "draft",
      title: "Description",
      status,
      source: "draft",
      content: { type: "doc", content: [] },
      pdf: null,
      updatedAt: new Date(),
    });
  }
}
