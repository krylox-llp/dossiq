/**
 * Branded identifiers. They are plain strings at runtime; the brand stops one
 * kind of id being passed where another is expected. Mint them only at
 * boundaries (cookie parsing, repositories, the Template Structure generator).
 */

declare const brand: unique symbol;
type Brand<T, B extends string> = T & { readonly [brand]: B };

export type SandboxId = Brand<string, "SandboxId">;
export type DossierId = Brand<string, "DossierId">;
export type LibraryDocumentId = Brand<string, "LibraryDocumentId">;
export type LibraryDocumentVersionId = Brand<string, "LibraryDocumentVersionId">;
/** A Section's stable path within a Template Structure plan (not a stored id). */
export type SectionKey = Brand<string, "SectionKey">;

export const asSandboxId = (value: string) => value as SandboxId;
export const asDossierId = (value: string) => value as DossierId;
export const asLibraryDocumentId = (value: string) => value as LibraryDocumentId;
export const asLibraryDocumentVersionId = (value: string) => value as LibraryDocumentVersionId;
export const asSectionKey = (value: string) => value as SectionKey;
