import type { DocumentCountByStatus } from "@/domain/document";
import type { ApplicationType, Format, NewDossierInputs, TargetAuthority } from "@/domain/dossier";
import type { DossierId, LibraryDocumentId, LibraryDocumentVersionId, SandboxId } from "@/domain/ids";
import type { TemplateStructurePlan } from "@/domain/templateStructure/plan";
import type { DossierTemplate } from "@/domain/templateStructure/template";

/**
 * Ports the use cases depend on. Every repository method takes the sandbox id
 * and must only read or write rows belonging to that sandbox.
 */

export type TemplateLookup = (targetAuthority: TargetAuthority) => DossierTemplate;

export interface SandboxRepository {
  /** Creates the sandbox if needed and records activity (for idle clean-up). */
  recordVisit(sandboxId: SandboxId): Promise<void>;
  /**
   * Atomically takes the right to seed: true only for the one caller that
   * should seed now (the sandbox is unseeded and no recent attempt is running).
   */
  tryStartSeeding(sandboxId: SandboxId): Promise<boolean>;
  /** Deletes every Dossier and Library Document in the sandbox, keeping the sandbox itself. */
  clearContent(sandboxId: SandboxId): Promise<void>;
  markSeeded(sandboxId: SandboxId): Promise<void>;
}

/**
 * Fills a sandbox with its starting content. Callers run it on an emptied
 * sandbox (see EnsureSandbox), so calling it again after a partial failure
 * converges on the same content without duplicates.
 */
export interface SandboxSeeder {
  seed(sandboxId: SandboxId): Promise<void>;
}

export interface DossierSummary {
  readonly id: DossierId;
  readonly productName: string;
  readonly dosageForm: string;
  readonly strengths: readonly string[];
  readonly targetAuthority: TargetAuthority;
  readonly applicationType: ApplicationType;
  readonly format: Format;
  readonly sectionCount: number;
  readonly documentCountByStatus: DocumentCountByStatus;
  readonly createdAt: Date;
}

export interface DossierRepository {
  /** Stores a new Dossier with its whole Template Structure atomically. */
  create(sandboxId: SandboxId, inputs: NewDossierInputs, plan: TemplateStructurePlan): Promise<{ dossierId: DossierId }>;
  listSummaries(sandboxId: SandboxId): Promise<DossierSummary[]>;
}

export interface NewLibraryDocument {
  readonly title: string;
  readonly category: string;
  readonly fileName: string;
  readonly storagePath: string;
}

export interface LibraryDocumentSummary {
  readonly id: LibraryDocumentId;
  readonly title: string;
  readonly category: string;
  readonly latestVersionNumber: number;
  /** The latest version; what a new link would pin. */
  readonly libraryDocumentVersionId: LibraryDocumentVersionId;
  readonly fileName: string;
}

export interface LibraryRepository {
  /** Adds a Library Document with its first version. */
  addDocument(
    sandboxId: SandboxId,
    document: NewLibraryDocument,
  ): Promise<{ libraryDocumentId: LibraryDocumentId; libraryDocumentVersionId: LibraryDocumentVersionId }>;
  listSummaries(sandboxId: SandboxId): Promise<LibraryDocumentSummary[]>;
}

export interface FileStorage {
  put(path: string, bytes: Uint8Array, contentType: string): Promise<void>;
  /** Deletes every file whose path starts with the prefix. Succeeds if there are none. */
  deletePrefix(prefix: string): Promise<void>;
}
