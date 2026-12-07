/**
 * In-memory adapters for use-case tests. One InMemorySandboxStore backs all
 * repositories so clearing a sandbox clears its Dossiers and Library.
 */
import { emptyDocumentCountByStatus } from "@/domain/document";
import type { NewDossierInputs } from "@/domain/dossier";
import {
  asDossierId,
  asLibraryDocumentId,
  asLibraryDocumentVersionId,
  type SandboxId,
} from "@/domain/ids";
import type { TemplateStructurePlan } from "@/domain/templateStructure/plan";
import type {
  DossierRepository,
  DossierSummary,
  FileStorage,
  LibraryDocumentSummary,
  LibraryRepository,
  NewLibraryDocument,
  SandboxRepository,
} from "../ports";

interface StoredDossier {
  readonly sandboxId: SandboxId;
  readonly id: string;
  readonly inputs: NewDossierInputs;
  readonly plan: TemplateStructurePlan;
}

interface StoredLibraryDocument extends NewLibraryDocument {
  readonly sandboxId: SandboxId;
  readonly id: string;
  readonly versionId: string;
}

export class InMemorySandboxStore {
  readonly sandboxes = new Map<SandboxId, { seeded: boolean; seeding: boolean }>();
  dossiers: StoredDossier[] = [];
  libraryDocuments: StoredLibraryDocument[] = [];
  readonly files = new Map<string, Uint8Array>();
  private sequence = 0;

  nextId(prefix: string): string {
    return `${prefix}-${++this.sequence}`;
  }
}

export class InMemorySandboxRepository implements SandboxRepository {
  /** Simulates the seeding lease expiring, so a crashed attempt can be retried. */
  leaseExpired = false;

  constructor(private readonly store: InMemorySandboxStore) {}

  async recordVisit(sandboxId: SandboxId) {
    if (!this.store.sandboxes.has(sandboxId)) this.store.sandboxes.set(sandboxId, { seeded: false, seeding: false });
  }

  async tryStartSeeding(sandboxId: SandboxId) {
    const sandbox = this.store.sandboxes.get(sandboxId)!;
    if (sandbox.seeded || (sandbox.seeding && !this.leaseExpired)) return false;
    sandbox.seeding = true;
    this.leaseExpired = false;
    return true;
  }

  async clearContent(sandboxId: SandboxId) {
    this.store.dossiers = this.store.dossiers.filter((dossier) => dossier.sandboxId !== sandboxId);
    this.store.libraryDocuments = this.store.libraryDocuments.filter((document) => document.sandboxId !== sandboxId);
  }

  async markSeeded(sandboxId: SandboxId) {
    this.store.sandboxes.set(sandboxId, { seeded: true, seeding: false });
  }
}

export class InMemoryDossierRepository implements DossierRepository {
  /** When set, the next create() throws once (to simulate a crash mid-seed). */
  failNextCreate = false;

  constructor(private readonly store: InMemorySandboxStore) {}

  async create(sandboxId: SandboxId, inputs: NewDossierInputs, plan: TemplateStructurePlan) {
    if (this.failNextCreate) {
      this.failNextCreate = false;
      throw new Error("simulated database failure");
    }
    const id = this.store.nextId("dossier");
    this.store.dossiers.push({ sandboxId, id, inputs, plan });
    return { dossierId: asDossierId(id) };
  }

  async listSummaries(sandboxId: SandboxId): Promise<DossierSummary[]> {
    return this.store.dossiers
      .filter((dossier) => dossier.sandboxId === sandboxId)
      .map(({ id, inputs, plan }) => {
        const counts = emptyDocumentCountByStatus();
        for (const document of plan.sections.flatMap((section) => section.documents)) counts[document.status]++;
        return {
          id: asDossierId(id),
          productName: inputs.product.name,
          dosageForm: inputs.product.dosageForm,
          strengths: inputs.product.strengths,
          targetAuthority: inputs.targetAuthority,
          applicationType: inputs.applicationType,
          format: inputs.format,
          sectionCount: plan.sections.length,
          documentCountByStatus: counts,
          createdAt: new Date(0),
        };
      });
  }

  plansFor(sandboxId: SandboxId): TemplateStructurePlan[] {
    return this.store.dossiers.filter((dossier) => dossier.sandboxId === sandboxId).map((dossier) => dossier.plan);
  }
}

export class InMemoryLibraryRepository implements LibraryRepository {
  constructor(private readonly store: InMemorySandboxStore) {}

  async addDocument(sandboxId: SandboxId, document: NewLibraryDocument) {
    const stored = { ...document, sandboxId, id: this.store.nextId("lib"), versionId: this.store.nextId("ver") };
    this.store.libraryDocuments.push(stored);
    return {
      libraryDocumentId: asLibraryDocumentId(stored.id),
      libraryDocumentVersionId: asLibraryDocumentVersionId(stored.versionId),
    };
  }

  async listSummaries(sandboxId: SandboxId): Promise<LibraryDocumentSummary[]> {
    return this.store.libraryDocuments
      .filter((document) => document.sandboxId === sandboxId)
      .map((document) => ({
        id: asLibraryDocumentId(document.id),
        title: document.title,
        category: document.category,
        latestVersionNumber: 1,
        libraryDocumentVersionId: asLibraryDocumentVersionId(document.versionId),
        fileName: document.fileName,
      }));
  }
}

export class InMemoryFileStorage implements FileStorage {
  constructor(private readonly store: InMemorySandboxStore) {}

  async put(path: string, bytes: Uint8Array) {
    this.store.files.set(path, bytes);
  }

  async deletePrefix(prefix: string) {
    for (const path of [...this.store.files.keys()]) if (path.startsWith(prefix)) this.store.files.delete(path);
  }

  paths(): string[] {
    return [...this.store.files.keys()];
  }
}

export function inMemoryAdapters() {
  const store = new InMemorySandboxStore();
  return {
    store,
    sandboxes: new InMemorySandboxRepository(store),
    dossiers: new InMemoryDossierRepository(store),
    library: new InMemoryLibraryRepository(store),
    storage: new InMemoryFileStorage(store),
  };
}
