import type { ApplicationType, Format, NewDossierInputs, TargetAuthority } from "@/domain/dossier";
import type { TemplateStructurePlan } from "@/domain/templateStructure/plan";

/**
 * Ports the use cases depend on. Every repository method takes the sandbox id
 * and must only read or write rows belonging to that sandbox.
 */

export interface SandboxRepository {
  /** Creates the sandbox if needed and records activity (for idle clean-up). */
  register(sandboxId: string): Promise<void>;
  /**
   * Atomically takes the right to seed: true only for the one caller that
   * should seed now (the sandbox is unseeded and no recent attempt is running).
   */
  tryStartSeeding(sandboxId: string): Promise<boolean>;
  markSeeded(sandboxId: string): Promise<void>;
}

/** Fills a freshly created sandbox with its starting content. */
export interface SandboxSeeder {
  seed(sandboxId: string): Promise<void>;
}

export interface DossierSummary {
  readonly id: string;
  readonly productName: string;
  readonly dosageForm: string;
  readonly strengths: readonly string[];
  readonly targetAuthority: TargetAuthority;
  readonly applicationType: ApplicationType;
  readonly format: Format;
  readonly sectionCount: number;
  readonly documentCount: number;
  readonly draftedDocumentCount: number;
  readonly createdAt: Date;
}

export interface DossierRepository {
  /** Stores a new Dossier with its whole Template Structure atomically. */
  create(sandboxId: string, inputs: NewDossierInputs, plan: TemplateStructurePlan): Promise<{ dossierId: string }>;
  listSummaries(sandboxId: string): Promise<DossierSummary[]>;
}

export interface NewLibraryDocument {
  readonly title: string;
  readonly category: string;
  readonly fileName: string;
  readonly storagePath: string;
}

export interface LibraryDocumentSummary {
  readonly id: string;
  readonly title: string;
  readonly category: string;
  readonly latestVersionNumber: number;
  readonly latestVersionId: string;
  readonly fileName: string;
}

export interface LibraryRepository {
  /** Adds a Library Document with its first version. */
  addDocument(sandboxId: string, document: NewLibraryDocument): Promise<{ libraryDocumentId: string; versionId: string }>;
  list(sandboxId: string): Promise<LibraryDocumentSummary[]>;
}

export interface FileStorage {
  put(path: string, bytes: Uint8Array, contentType: string): Promise<void>;
}

/** A certificate-style PDF used to stand in for real Library Documents in the demo. */
export interface DemoCertificate {
  readonly heading: string;
  readonly issuer: string;
  readonly lines: readonly string[];
}

export interface DemoCertificateRenderer {
  render(certificate: DemoCertificate): Promise<Uint8Array>;
}
