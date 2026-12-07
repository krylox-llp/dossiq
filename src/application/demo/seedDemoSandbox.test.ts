import { describe, expect, it } from "vitest";
import { templateFor } from "@/domain/templates";
import type { TemplateStructurePlan } from "@/domain/templateStructure/plan";
import { findSectionByCode } from "@/domain/templateStructure/plan";
import { listPlaceholders } from "@/domain/draftContent";
import type { DossierRepository, FileStorage, LibraryRepository, NewLibraryDocument } from "../ports";
import { DEMO_LIBRARY } from "./demoContent";
import { SeedDemoSandbox } from "./seedDemoSandbox";

function fakes() {
  const stored: string[] = [];
  const libraryAdds: NewLibraryDocument[] = [];
  let createdPlan: TemplateStructurePlan | null = null;

  const storage: FileStorage = { put: async (path) => void stored.push(path) };
  const library: LibraryRepository = {
    addDocument: async (_sandboxId, document) => {
      libraryAdds.push(document);
      return { libraryDocumentId: `doc-${libraryAdds.length}`, versionId: `ver-${libraryAdds.length}` };
    },
    list: async () => [],
  };
  const dossiers: DossierRepository = {
    create: async (_sandboxId, _inputs, plan) => {
      createdPlan = plan;
      return { dossierId: "dossier-1" };
    },
    listSummaries: async () => [],
  };
  return { stored, libraryAdds, storage, library, dossiers, plan: () => createdPlan! };
}

describe("SeedDemoSandbox", () => {
  it("stores every Library PDF under the sandbox prefix and links site certificates into Module 1", async () => {
    const f = fakes();
    let key = 0;
    const seeder = new SeedDemoSandbox(templateFor, f.dossiers, f.library, f.storage, { render: async () => new Uint8Array([1]) }, () => `k${key++}`);

    await seeder.seed("sbx");

    expect(f.stored).toHaveLength(DEMO_LIBRARY.length);
    expect(f.stored.every((path) => path.startsWith("sandboxes/sbx/library/"))).toBe(true);
    const plan = f.plan();
    expect(findSectionByCode(plan, "1.7").documents).toEqual([
      expect.objectContaining({ kind: "library_link", libraryDocumentVersionId: "ver-1" }),
    ]);
    expect(findSectionByCode(plan, "1.6").documents[0]).toMatchObject({ kind: "library_link", libraryDocumentVersionId: "ver-2" });
  });

  it("arrives with 3.2.P.1 drafted with real values", async () => {
    const f = fakes();
    await new SeedDemoSandbox(templateFor, f.dossiers, f.library, f.storage, { render: async () => new Uint8Array() }).seed("sbx");
    const description = findSectionByCode(f.plan(), "3.2.P.1").documents[0];
    expect(description.status).toBe("drafted");
    expect(description.kind === "draft" && listPlaceholders(description.content)).toEqual(["film-coating system"]);
  });
});
