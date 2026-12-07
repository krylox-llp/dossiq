import type { DocumentStatus } from "./documentStatus";
import { DOCUMENT_STATUSES } from "./documentStatus";

/** How a Document's content is supplied (GLOSSARY: Document, Draft, Library Document). */
export const DOCUMENT_KINDS = ["draft", "upload", "library_link"] as const;
export type DocumentKind = (typeof DOCUMENT_KINDS)[number];

export type DocumentCountByStatus = Readonly<Record<DocumentStatus, number>>;

export function emptyDocumentCountByStatus(): Record<DocumentStatus, number> {
  return Object.fromEntries(DOCUMENT_STATUSES.map((status) => [status, 0])) as Record<DocumentStatus, number>;
}

export function totalDocuments(counts: DocumentCountByStatus): number {
  return DOCUMENT_STATUSES.reduce((sum, status) => sum + counts[status], 0);
}
