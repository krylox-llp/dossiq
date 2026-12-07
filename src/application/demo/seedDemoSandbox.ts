import { parseBoilerplate } from "@/domain/draftContent";
import type { LibraryDocumentVersionId, SandboxId } from "@/domain/ids";
import {
  addPlannedDocument,
  findSectionByCode,
  replacePlannedDraft,
  type TemplateStructurePlan,
} from "@/domain/templateStructure/plan";
import { planNewDossier } from "../createDossier";
import type { DossierRepository, FileStorage, LibraryRepository, SandboxSeeder, TemplateLookup } from "../ports";
import { storagePaths } from "../storagePaths";
import { DEMO_DESCRIPTION_AND_COMPOSITION, DEMO_DOSSIER_INPUTS, DEMO_LIBRARY, type DemoLibraryEntry } from "./demoContent";
import type { DemoCertificateRenderer } from "./ports";

interface StoredLibraryEntry {
  readonly entry: DemoLibraryEntry;
  readonly libraryDocumentVersionId: LibraryDocumentVersionId;
}

/**
 * Fills an empty sandbox with the demo Library and the fictional Paracetamol
 * 500 mg Dossier, with one Section drafted and the site certificates linked.
 */
export class SeedDemoSandbox implements SandboxSeeder {
  constructor(
    private readonly templateFor: TemplateLookup,
    private readonly dossiers: DossierRepository,
    private readonly library: LibraryRepository,
    private readonly storage: FileStorage,
    private readonly certificates: DemoCertificateRenderer,
    private readonly newKey: () => string = () => crypto.randomUUID(),
  ) {}

  async seed(sandboxId: SandboxId): Promise<void> {
    const stored = await Promise.all(DEMO_LIBRARY.map((entry) => this.storeLibraryEntry(sandboxId, entry)));
    await this.dossiers.create(sandboxId, DEMO_DOSSIER_INPUTS, this.demoPlan(stored));
  }

  private async storeLibraryEntry(sandboxId: SandboxId, entry: DemoLibraryEntry): Promise<StoredLibraryEntry> {
    const storagePath = storagePaths.libraryVersion({
      sandboxId,
      documentKey: this.newKey(),
      versionNumber: 1,
      fileName: entry.fileName,
    });
    await this.storage.put(storagePath, await this.certificates.render(entry.certificate), "application/pdf");
    const { libraryDocumentVersionId } = await this.library.addDocument(sandboxId, {
      title: entry.title,
      category: entry.category,
      fileName: entry.fileName,
      storagePath,
    });
    return { entry, libraryDocumentVersionId };
  }

  private demoPlan(stored: readonly StoredLibraryEntry[]): TemplateStructurePlan {
    let plan = planNewDossier(this.templateFor, DEMO_DOSSIER_INPUTS);

    plan = replacePlannedDraft(
      plan,
      findSectionByCode(plan, "3.2.P.1").key,
      parseBoilerplate(DEMO_DESCRIPTION_AND_COMPOSITION),
      "drafted",
    );

    for (const { entry, libraryDocumentVersionId } of stored) {
      if (!entry.linkIntoSection) continue;
      plan = addPlannedDocument(plan, findSectionByCode(plan, entry.linkIntoSection).key, {
        kind: "library_link",
        title: entry.title,
        libraryDocumentVersionId,
        status: "drafted",
      });
    }
    return plan;
  }
}
