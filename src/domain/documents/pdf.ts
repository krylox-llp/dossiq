/**
 * A Document's content can be written in the editor (a Draft), or supplied as
 * a PDF: uploaded, or imported from a link (a copy is kept, with the source
 * URL recorded). The written Draft is kept when a PDF is used, so a Section
 * can switch back.
 */

export const DOCUMENT_SOURCES = ["draft", "upload", "link"] as const;
export type DocumentSource = (typeof DOCUMENT_SOURCES)[number];

export const MAX_PDF_BYTES = 25 * 1024 * 1024;
export const MAX_PDF_URL_LENGTH = 2_000;

export class InvalidPdfError extends Error {
  constructor(reason: string) {
    super(reason);
    this.name = "InvalidPdfError";
  }
}

/** PDF files start with `%PDF-`. */
export function assertPdf(bytes: Uint8Array): void {
  if (bytes.byteLength === 0) throw new InvalidPdfError("The file is empty.");
  if (bytes.byteLength > MAX_PDF_BYTES) throw new InvalidPdfError("PDFs can be at most 25 MB.");
  const magic = [0x25, 0x50, 0x44, 0x46, 0x2d];
  if (!magic.every((byte, i) => bytes[i] === byte)) throw new InvalidPdfError("That file isn’t a PDF.");
}

/** A safe display file name ending in .pdf. */
export function pdfFileName(name: string): string {
  const base = name
    .split(/[\\/]/)
    .pop()!
    .replace(/\.pdf$/i, "")
    .replace(/[\u0000-\u001f\u007f<>:"|?*]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 150)
    .trim();
  return `${base || "document"}.pdf`;
}

/** The file name a link points at, e.g. https://x/certs/GMP%20cert.pdf → "GMP cert.pdf". */
export function fileNameFromUrl(url: string): string {
  try {
    const last = new URL(url).pathname.split("/").filter(Boolean).pop() ?? "";
    return pdfFileName(decodeURIComponent(last));
  } catch {
    return pdfFileName("");
  }
}

/** The storage folder holding all of a Dossier's files. */
export function dossierStorageFolder(dossierId: string): string {
  return `dossiers/${dossierId}/`;
}

/** Where one PDF for a Document is stored; each upload gets a fresh id so files are never overwritten. */
export function pdfStoragePath(dossierId: string, documentId: string, uploadId: string): string {
  return `dossiers/${dossierId}/documents/${documentId}/${uploadId}.pdf`;
}

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

/** True when `path` is a PDF path issued for exactly this Document (so a client can't attach someone else's file). */
export function isPdfPathFor(path: string, dossierId: string, documentId: string): boolean {
  return new RegExp(`^dossiers/${dossierId}/documents/${documentId}/${UUID}\\.pdf$`, "i").test(path);
}

/** Only http(s) links of sensible length can be imported. */
export function assertImportableUrl(url: string): URL {
  if (url.length > MAX_PDF_URL_LENGTH) throw new InvalidPdfError("That link is too long.");
  let parsed: URL;
  try {
    parsed = new URL(url.trim());
  } catch {
    throw new InvalidPdfError("That isn’t a valid link.");
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") throw new InvalidPdfError("Only http(s) links can be imported.");
  if (parsed.username || parsed.password) throw new InvalidPdfError("Links with a username or password aren’t supported.");
  return parsed;
}
