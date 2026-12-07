import { parseBoilerplate } from "@/domain/draftContent";
import { generateTemplateStructure } from "@/domain/templateStructure/generateTemplateStructure";
import {
  addPlannedDocument,
  findSectionByCode,
  replacePlannedDraft,
  type TemplateStructurePlan,
} from "@/domain/templateStructure/plan";
import type { TemplateLookup } from "../createDossier";
import type {
  DemoCertificateRenderer,
  DossierRepository,
  FileStorage,
  LibraryRepository,
  SandboxSeeder,
} from "../ports";
import { storagePaths } from "../storagePaths";
import { DEMO_DESCRIPTION_AND_COMPOSITION, DEMO_DOSSIER_INPUTS, DEMO_LIBRARY, type DemoLibraryEntry } from "./demoContent";

interface StoredLibraryEntry {
  readonly entry: DemoLibraryEntry;
  readonly versionId: string;
}

/**
 * Fills a new sandbox with the demo Library and the fictional Paracetamol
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

  async seed(sandboxId: string): Promise<void> {
    const stored = await Promise.all(DEMO_LIBRARY.map((entry) => this.storeLibraryEntry(sandboxId, entry)));
    await this.dossiers.create(sandboxId, DEMO_DOSSIER_INPUTS, this.demoPlan(stored));
  }

  private async storeLibraryEntry(sandboxId: string, entry: DemoLibraryEntry): Promise<StoredLibraryEntry> {
    const storagePath = storagePaths.libraryVersion(sandboxId, this.newKey(), 1, entry.fileName);
    await this.storage.put(storagePath, await this.certificates.render(entry.certificate), "application/pdf");
    const { versionId } = await this.library.addDocument(sandboxId, {
      title: entry.title,
      category: entry.category,
      fileName: entry.fileName,
      storagePath,
    });
    return { entry, versionId };
  }

  private demoPlan(stored: readonly StoredLibraryEntry[]): TemplateStructurePlan {
    let plan = generateTemplateStructure(this.templateFor(DEMO_DOSSIER_INPUTS.targetAuthority), DEMO_DOSSIER_INPUTS);

    plan = replacePlannedDraft(
      plan,
      findSectionByCode(plan, "3.2.P.1").key,
      parseBoilerplate(DEMO_DESCRIPTION_AND_COMPOSITION),
      "drafted",
    );

    for (const { entry, versionId } of stored) {
      if (!entry.linkIntoSection) continue;
      plan = addPlannedDocument(plan, findSectionByCode(plan, entry.linkIntoSection).key, {
        kind: "library_link",
        title: entry.title,
        libraryDocumentVersionId: versionId,
        status: "drafted",
      });
    }
    return plan;
  }
}
