import { describe, expect, it } from "vitest";
import { listPlaceholders } from "@/domain/draftContent";
import { asSandboxId } from "@/domain/ids";
import { findSectionByCode } from "@/domain/templateStructure/plan";
import { templateFor } from "@/domain/templates";
import { inMemoryAdapters } from "../testing/inMemoryAdapters";
import { DEMO_LIBRARY } from "./demoContent";
import { SeedDemoSandbox } from "./seedDemoSandbox";

const sandboxId = asSandboxId("sbx");
const renderer = { render: async () => new Uint8Array([1]) };

function seeder() {
  const adapters = inMemoryAdapters();
  let key = 0;
  const seed = new SeedDemoSandbox(templateFor, adapters.dossiers, adapters.library, adapters.storage, renderer, () => `k${key++}`);
  return { ...adapters, seed };
}

describe("SeedDemoSandbox", () => {
  it("stores every Library PDF under the sandbox prefix and links site certificates into Module 1", async () => {
    const { seed, storage, library, dossiers } = seeder();
    await seed.seed(sandboxId);

    expect(storage.paths()).toHaveLength(DEMO_LIBRARY.length);
    expect(storage.paths().every((path) => path.startsWith("sandboxes/sbx/library/"))).toBe(true);

    const versionByTitle = new Map(
      (await library.listSummaries(sandboxId)).map((doc) => [doc.title, doc.libraryDocumentVersionId]),
    );
    const [plan] = dossiers.plansFor(sandboxId);
    expect(findSectionByCode(plan, "1.7").documents).toEqual([
      expect.objectContaining({ kind: "library_link", libraryDocumentVersionId: versionByTitle.get("GMP certificate — Unit II") }),
    ]);
    expect(findSectionByCode(plan, "1.6").documents).toEqual([
      expect.objectContaining({
        kind: "library_link",
        libraryDocumentVersionId: versionByTitle.get("Manufacturing licence — Unit II"),
      }),
    ]);
  });

  it("arrives with 3.2.P.1 drafted with real values", async () => {
    const { seed, dossiers } = seeder();
    await seed.seed(sandboxId);
    const description = findSectionByCode(dossiers.plansFor(sandboxId)[0], "3.2.P.1").documents[0];
    expect(description.status).toBe("drafted");
    expect(description.kind === "draft" && listPlaceholders(description.content)).toEqual(["film-coating system"]);
  });
});
