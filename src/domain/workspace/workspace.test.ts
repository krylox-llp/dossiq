import { describe, expect, it } from "vitest";
import type { NewDossierInputs } from "../dossier";
import { cdscoTemplate } from "../templates";
import { generateTemplateStructure } from "../templateStructure/generateTemplateStructure";
import {
  buildSectionTree,
  classifyPlan,
  draftingProgress,
  firstDraftSection,
  moduleOfTopLevelCode,
  sectionPath,
  UnknownModuleError,
  type WorkspaceSection,
} from "./workspace";

function section(overrides: Partial<WorkspaceSection> & Pick<WorkspaceSection, "id">): WorkspaceSection {
  return {
    parentId: null,
    code: overrides.id,
    title: overrides.id,
    position: 0,
    required: true,
    kind: "group",
    module: 3,
    document: null,
    ...overrides,
  };
}

const SECTIONS: WorkspaceSection[] = [
  section({ id: "m3", position: 2 }),
  section({ id: "m1", position: 0 }),
  section({ id: "p", parentId: "m3", position: 0 }),
  section({ id: "p2", parentId: "p", position: 1, kind: "draft", document: { id: "d2", status: "empty", source: "draft" } }),
  section({ id: "p1", parentId: "p", position: 0, kind: "draft", document: { id: "d1", status: "drafted", source: "draft" } }),
  section({ id: "pdf", parentId: "m1", position: 0, kind: "pdf" }),
  section({ id: "pdf2", parentId: "m1", position: 1, kind: "pdf", document: { id: "d3", status: "drafted", source: "upload" } }),
];

describe("workspace", () => {
  it("nests sections in position order", () => {
    const tree = buildSectionTree(SECTIONS);
    expect(tree.map((node) => node.id)).toEqual(["m1", "m3"]);
    expect(tree[1].children[0].children.map((node) => node.id)).toEqual(["p1", "p2"]);
  });

  it("returns the path from the module down to a section", () => {
    expect(sectionPath(SECTIONS, "p2").map((s) => s.id)).toEqual(["m3", "p", "p2"]);
    expect(sectionPath(SECTIONS, "missing")).toEqual([]);
  });

  it("counts started drafts and finds the first draft in tree order", () => {
    expect(draftingProgress(SECTIONS)).toEqual({ drafted: 2, total: 4 });
    expect(firstDraftSection(SECTIONS)?.id).toBe("p1");
  });

  it("reads module numbers from M1–M5 codes only", () => {
    expect(moduleOfTopLevelCode("M4")).toBe(4);
    expect(() => moduleOfTopLevelCode("3.2")).toThrow(UnknownModuleError);
  });

  it("classifies a real CDSCO plan into folders, drafts and PDFs with their modules", () => {
    const inputs: NewDossierInputs = {
      product: { name: "Paracetamol 500 mg Tablets", dosageForm: "Film-coated tablet", strengths: ["500 mg"] },
      drugSubstances: [{ name: "Paracetamol", manufacturer: "Example API Ltd" }],
      applicant: { name: "Demo Pharma Pvt Ltd", address: "Mumbai" },
      manufacturingSite: { name: "Demo Pharma Plant 1", address: "Baddi" },
      targetAuthority: "CDSCO",
      applicationType: "approved_drug",
      format: "CTD",
    };
    const classified = classifyPlan(generateTemplateStructure(cdscoTemplate, inputs));
    const kinds = new Set(classified.map((c) => c.kind));
    expect(kinds).toEqual(new Set(["group", "draft", "pdf"]));
    expect(classified.filter((c) => c.section.parentKey === null).map((c) => c.module)).toEqual([1, 2, 3, 4, 5]);
    const p1 = classified.find((c) => c.section.code === "3.2.P.1");
    expect(p1?.module).toBe(3);
  });
});
