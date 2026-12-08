import type { ActivityAction } from "@/domain/dashboard/model";
import type { DocumentSource } from "@/domain/documents/pdf";
import type { DocumentStatus } from "@/domain/documentStatus";
import type { NewDossierInputs } from "@/domain/dossier";
import type { EditorDocument } from "@/domain/draftContent";
import type { RepeatKeys } from "@/domain/templateStructure/generateTemplateStructure";
import type { StoredSection, StructureChange, UnkeyedSection } from "@/domain/workspace/reconcile";
import type { ClassifiedSection, SectionKind, Workspace } from "@/domain/workspace/workspace";

/** Who is acting: the signed-in user. */
export interface Actor {
  readonly id: string;
  readonly name: string;
}

export interface NewDossierRecord {
  readonly organisationId: string;
  readonly createdBy: Actor;
  readonly inputs: NewDossierInputs;
  readonly repeatKeys: RepeatKeys;
  readonly sections: readonly ClassifiedSection[];
}

/** A Dossier's details and Sections, as needed to edit it. */
export interface DossierDetails {
  readonly inputs: NewDossierInputs;
  /** Null for Dossiers created before stable ids existed (their keys are positions). */
  readonly repeatKeys: RepeatKeys | null;
  readonly sections: readonly (Omit<StoredSection, "planKey"> & UnkeyedSection & { readonly planKey: string | null })[];
}

export interface DossierEdit {
  readonly inputs: NewDossierInputs;
  readonly repeatKeys: RepeatKeys;
  readonly change: StructureChange;
}

export interface TrashedDossier {
  readonly id: string;
  readonly productName: string;
  readonly deletedAt: Date;
}

export interface DraftDocument {
  readonly id: string;
  readonly dossierId: string;
  readonly sectionId: string;
  readonly sectionCode: string;
  readonly sectionTitle: string;
  readonly productName: string;
  readonly title: string;
  readonly sectionKind: SectionKind;
  readonly status: DocumentStatus;
  /** Which content is the Document's: the written Draft, or a PDF. */
  readonly source: DocumentSource;
  /** The written Draft (kept even while a PDF is used). */
  readonly content: EditorDocument;
  readonly pdf: StoredPdf | null;
  readonly updatedAt: Date;
}

export interface StoredPdf {
  readonly storagePath: string;
  readonly fileName: string;
  /** Where an imported PDF was copied from. */
  readonly sourceUrl: string | null;
  readonly sizeBytes: number;
}

/** A Section as needed to add a PDF to it. */
export interface SectionRef {
  readonly id: string;
  readonly dossierId: string;
  readonly kind: SectionKind;
  readonly document: { readonly id: string; readonly status: DocumentStatus } | null;
}

export interface PdfUpdate {
  readonly documentId: string;
  readonly source: Exclude<DocumentSource, "draft">;
  readonly pdf: StoredPdf;
  readonly status: DocumentStatus;
  readonly actor: Actor;
}

export interface DraftUpdate {
  readonly documentId: string;
  readonly content: EditorDocument;
  readonly status: DocumentStatus;
  readonly unresolvedPlaceholders: number;
  readonly actor: Actor;
  /** Recorded in the activity feed when the save changes the Document's status. */
  readonly activity: ActivityAction | null;
}

/** Every method is scoped by organisation: a Dossier in another organisation is "not found". */
export interface DossierRepository {
  create(record: NewDossierRecord): Promise<string>;
  workspace(organisationId: string, dossierId: string): Promise<Workspace | null>;
  document(organisationId: string, documentId: string): Promise<DraftDocument | null>;
  saveDraft(organisationId: string, update: DraftUpdate): Promise<void>;
  section(organisationId: string, sectionId: string): Promise<SectionRef | null>;
  /** The Section's Document, created (empty, with a blank Draft) if it has none yet. */
  ensureDocument(organisationId: string, sectionId: string): Promise<{ readonly id: string; readonly status: DocumentStatus }>;
  /** Makes the PDF the Document's content and records the upload or import in the activity feed. */
  setPdf(organisationId: string, update: PdfUpdate): Promise<void>;
  /** Makes the written Draft the Document's content again (the PDF file is kept). */
  useDraft(organisationId: string, documentId: string): Promise<void>;

  details(organisationId: string, dossierId: string): Promise<DossierDetails | null>;
  /** Records plan keys found for Sections stored without them. */
  setPlanKeys(organisationId: string, dossierId: string, keys: ReadonlyMap<string, string>): Promise<void>;
  /** Saves new details and applies the structure change, all at once. */
  applyEdit(organisationId: string, dossierId: string, edit: DossierEdit): Promise<void>;

  trash(organisationId: string, dossierId: string): Promise<boolean>;
  restore(organisationId: string, dossierId: string): Promise<boolean>;
  trashed(organisationId: string): Promise<TrashedDossier[]>;
  /** Deletes a trashed Dossier with its Sections and Documents; false if it isn't in the Trash. */
  deletePermanently(organisationId: string, dossierId: string): Promise<boolean>;
}

/** Private file storage for PDFs. */
export interface PdfStorage {
  /** A one-time URL token the browser uploads the file with, straight to storage. */
  createUploadTarget(path: string): Promise<UploadTarget>;
  download(path: string): Promise<Uint8Array>;
  upload(path: string, bytes: Uint8Array): Promise<void>;
  remove(path: string): Promise<void>;
  /** Deletes every file under a folder, e.g. all of a Dossier's PDFs (including replaced ones). */
  removeFolder(prefix: string): Promise<void>;
  /** Short-lived URLs to view the PDF, or download it under `fileName`. */
  signedUrls(path: string, fileName: string, expiresInSeconds: number): Promise<{ readonly view: string; readonly download: string }>;
}

export interface UploadTarget {
  readonly bucket: string;
  readonly path: string;
  readonly token: string;
}

/** Downloads a PDF from a public link, refusing internal addresses. */
export interface PdfFetcher {
  fetch(url: URL): Promise<Uint8Array>;
}

/** What the Assistant knows when asked to write into a Section. */
export interface AssistantRequest {
  readonly prompt: string;
  readonly sectionCode: string;
  readonly sectionTitle: string;
  readonly productName: string;
}

export interface Assistant {
  /** Text to insert into, or replace, the Document. `[label]` marks a Placeholder. */
  reply(request: AssistantRequest): Promise<string>;
}
