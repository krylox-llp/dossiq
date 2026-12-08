import {
  assertImportableUrl,
  assertPdf,
  fileNameFromUrl,
  InvalidPdfError,
  isPdfPathFor,
  MAX_PDF_BYTES,
  pdfFileName,
  pdfStoragePath,
} from "@/domain/documents/pdf";
import { transitionDocumentStatus, type DocumentStatus } from "@/domain/documentStatus";
import { NotFoundError } from "./dossiers";
import type { Actor, DossierRepository, PdfFetcher, PdfStorage, UploadTarget } from "./ports";

/** Use cases for supplying a Section's Document as a PDF (uploaded, or imported from a link) and viewing it. */

export class DocumentLockedError extends Error {
  constructor() {
    super("This document is in review and can’t be changed.");
    this.name = "DocumentLockedError";
  }
}

/** Adding a PDF counts as an edit: the Document becomes Drafted; one in review is locked. */
function statusAfterChange(current: DocumentStatus): DocumentStatus {
  if (current === "in_review") throw new DocumentLockedError();
  return transitionDocumentStatus(current, "edit", "author").to;
}

export class PdfDocuments {
  constructor(
    private readonly dossiers: DossierRepository,
    private readonly storage: PdfStorage,
    private readonly fetcher: PdfFetcher,
    private readonly newId: () => string = () => crypto.randomUUID(),
  ) {}

  /** Step 1 of an upload: checks the file's size, and returns where the browser may upload it. */
  async prepareUpload(organisationId: string, sectionId: string, sizeBytes: number): Promise<UploadTarget> {
    if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) throw new InvalidPdfError("The file is empty.");
    if (sizeBytes > MAX_PDF_BYTES) throw new InvalidPdfError("PDFs can be at most 25 MB.");
    const { dossierId, document } = await this.documentFor(organisationId, sectionId);
    statusAfterChange(document.status);
    return this.storage.createUploadTarget(pdfStoragePath(dossierId, document.id, this.newId()));
  }

  /** Step 2 of an upload: checks the stored file really is a PDF, then makes it the Document's content. */
  async completeUpload(organisationId: string, actor: Actor, sectionId: string, path: string, fileName: string): Promise<void> {
    const { dossierId, document } = await this.documentFor(organisationId, sectionId);
    if (!isPdfPathFor(path, dossierId, document.id)) throw new InvalidPdfError("That upload doesn’t belong to this document.");
    const bytes = await this.storage.download(path);
    try {
      assertPdf(bytes);
    } catch (error) {
      await this.storage.remove(path);
      throw error;
    }
    await this.dossiers.setPdf(organisationId, {
      documentId: document.id,
      source: "upload",
      pdf: { storagePath: path, fileName: pdfFileName(fileName), sourceUrl: null, sizeBytes: bytes.byteLength },
      status: statusAfterChange(document.status),
      actor,
    });
  }

  /** Downloads the PDF at `url`, keeps a copy, and makes it the Document's content (the link is recorded). */
  async importFromLink(organisationId: string, actor: Actor, sectionId: string, url: string): Promise<void> {
    const parsed = assertImportableUrl(url);
    const { dossierId, document } = await this.documentFor(organisationId, sectionId);
    const status = statusAfterChange(document.status);
    const bytes = await this.fetcher.fetch(parsed);
    assertPdf(bytes);
    const path = pdfStoragePath(dossierId, document.id, this.newId());
    await this.storage.upload(path, bytes);
    await this.dossiers.setPdf(organisationId, {
      documentId: document.id,
      source: "link",
      pdf: { storagePath: path, fileName: fileNameFromUrl(parsed.toString()), sourceUrl: parsed.toString(), sizeBytes: bytes.byteLength },
      status,
      actor,
    });
  }

  /** For a PDF Section with no Document yet: creates one to write in the editor instead. */
  async writeInstead(organisationId: string, sectionId: string): Promise<void> {
    await this.documentFor(organisationId, sectionId);
  }

  /** Shows the written Draft again instead of the PDF. */
  async useWrittenDraft(organisationId: string, documentId: string): Promise<void> {
    const document = await this.dossiers.document(organisationId, documentId);
    if (!document) throw new NotFoundError("Document");
    if (document.status === "in_review") throw new DocumentLockedError();
    await this.dossiers.useDraft(organisationId, documentId);
  }

  /** Short-lived links to view and download the Document's PDF, or null if it has none. */
  async viewLinks(organisationId: string, documentId: string): Promise<{ view: string; download: string } | null> {
    const document = await this.dossiers.document(organisationId, documentId);
    if (!document?.pdf) return null;
    return this.storage.signedUrls(document.pdf.storagePath, document.pdf.fileName, VIEW_LINK_TTL_SECONDS);
  }

  private async documentFor(organisationId: string, sectionId: string) {
    const section = await this.dossiers.section(organisationId, sectionId);
    if (!section || section.kind === "group") throw new NotFoundError("Section");
    const document = section.document ?? (await this.dossiers.ensureDocument(organisationId, sectionId));
    return { dossierId: section.dossierId, document };
  }
}

export const VIEW_LINK_TTL_SECONDS = 60 * 60;
