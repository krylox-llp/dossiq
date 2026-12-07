import type { DossierRepository, DossierSummary, LibraryDocumentSummary, LibraryRepository } from "./ports";

export interface SandboxOverview {
  readonly dossiers: readonly DossierSummary[];
  readonly libraryDocuments: readonly LibraryDocumentSummary[];
}

/** What a sandbox contains: its Dossiers and its Document Library. */
export class GetSandboxOverview {
  constructor(
    private readonly dossiers: DossierRepository,
    private readonly library: LibraryRepository,
  ) {}

  async execute(sandboxId: string): Promise<SandboxOverview> {
    const [dossiers, libraryDocuments] = await Promise.all([
      this.dossiers.listSummaries(sandboxId),
      this.library.list(sandboxId),
    ]);
    return { dossiers, libraryDocuments };
  }
}
