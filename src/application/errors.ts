/** Raised when a plan links Library Document versions from another sandbox (or that do not exist). */
export class LibraryVersionNotInSandboxError extends Error {
  constructor(readonly libraryDocumentVersionIds: readonly string[]) {
    super(`Library Document versions not in this sandbox: ${libraryDocumentVersionIds.join(", ")}`);
    this.name = "LibraryVersionNotInSandboxError";
  }
}
