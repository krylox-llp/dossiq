import { describe, expect, it } from "vitest";
import { APPLICATION_TYPES, InvalidDossierInputsError, type NewDossierInputs } from "../dossier";
import { listPlaceholders } from "../draftContent";
import { cdscoTemplate } from "../templates";
import { generateTemplateStructure } from "./generateTemplateStructure";
import { findSectionByCode, type TemplateStructurePlan } from "./plan";
import { draftSection, pdfSection, sectionGroup, type DossierTemplate } from "./template";
import { UnknownTemplateTokenError } from "./templateTokens";

const inputs: NewDossierInputs = {
  product: { name: "Examplol tablets", dosageForm: "film-coated tablets", strengths: ["250 mg", "500 mg"] },
  drugSubstances: [
    { name: "Examplol", manufacturer: "Maker A" },
    { name: "Otherine", manufacturer: "Maker B" },
  ],
  applicant: { name: "Applicant Co", address: "1 Road" },
  manufacturingSite: { name: "Site One", address: "2 Road" },
  targetAuthority: "CDSCO",
  applicationType: "approved_drug",
  format: "CTD",
};

const codes = (plan: TemplateStructurePlan) => plan.sections.map((section) => section.code);
const textOf = (plan: TemplateStructurePlan, code: string) =>
  JSON.stringify(findSectionByCode(plan, code).documents[0]);

describe("generateTemplateStructure", () => {
  const tinyTemplate: DossierTemplate = {
    targetAuthority: "CDSCO",
    modules: [
      sectionGroup("M3", "Quality", [
        sectionGroup("3.2.S", "{{drugSubstance.name}} · {{drugSubstance.manufacturer}}", [draftSection("3.2.S.1", "General", "About {{drugSubstance.name}} [x]")], {
          repeat: "per_drug_substance",
        }),
        sectionGroup("3.2.P", "{{product.dosageForm}}, {{strength}}", [pdfSection("3.2.P.8.3", "Stability data")], { repeat: "per_strength" }),
        draftSection("3.9", "New drugs only", "x", { appliesTo: ["new_drug"] }),
        draftSection("1.1", "Cover", "From {{applicant.name}}", { prefilled: true, required: false }),
      ]),
    ],
  };

  it("repeats groups per drug substance and per strength with rendered titles", () => {
    const plan = generateTemplateStructure(tinyTemplate, inputs);
    const titles = plan.sections.filter((s) => s.code === "3.2.S" || s.code === "3.2.P").map((s) => s.title);
    expect(titles).toEqual([
      "Examplol · Maker A",
      "Otherine · Maker B",
      "film-coated tablets, 250 mg",
      "film-coated tablets, 500 mg",
    ]);
    expect(plan.sections.filter((s) => s.code === "3.2.S.1")).toHaveLength(2);
  });

  it("gives every child the key of its own repeated parent", () => {
    const plan = generateTemplateStructure(tinyTemplate, inputs);
    const parents = plan.sections.filter((s) => s.code === "3.2.S");
    const children = plan.sections.filter((s) => s.code === "3.2.S.1");
    expect(children.map((c) => c.parentKey)).toEqual(parents.map((p) => p.key));
    expect(new Set(plan.sections.map((s) => s.key)).size).toBe(plan.sections.length);
  });

  it("lists parents before children", () => {
    const plan = generateTemplateStructure(tinyTemplate, inputs);
    const seen = new Set<string>();
    for (const section of plan.sections) {
      if (section.parentKey) expect(seen.has(section.parentKey)).toBe(true);
      seen.add(section.key);
    }
  });

  it("filters Sections by Application Type", () => {
    expect(codes(generateTemplateStructure(tinyTemplate, inputs))).not.toContain("3.9");
    expect(codes(generateTemplateStructure(tinyTemplate, { ...inputs, applicationType: "new_drug" }))).toContain("3.9");
  });

  it("starts Draft leaves as Empty, prefilled ones as Drafted, and PDF leaves with no Documents", () => {
    const plan = generateTemplateStructure(tinyTemplate, inputs);
    expect(plan.sections.find((s) => s.code === "3.2.S.1")?.documents[0]).toMatchObject({ kind: "draft", status: "empty" });
    expect(findSectionByCode(plan, "1.1").documents[0]).toMatchObject({ status: "drafted" });
    expect(plan.sections.find((s) => s.code === "3.2.P.8.3")?.documents).toEqual([]);
  });

  it("renders tokens in boilerplate and keeps [labels] as Placeholders", () => {
    const plan = generateTemplateStructure(tinyTemplate, inputs);
    expect(textOf(plan, "1.1")).toContain("From Applicant Co");
    const first = plan.sections.find((s) => s.code === "3.2.S.1")!.documents[0];
    expect(first.kind === "draft" && listPlaceholders(first.content)).toEqual(["x"]);
  });

  it("defaults Sections to required", () => {
    const plan = generateTemplateStructure(tinyTemplate, inputs);
    expect(findSectionByCode(plan, "M3").required).toBe(true);
    expect(findSectionByCode(plan, "1.1").required).toBe(false);
  });

  it("rejects unknown tokens", () => {
    const broken: DossierTemplate = { targetAuthority: "CDSCO", modules: [sectionGroup("M1", "{{nope}}", [])] };
    expect(() => generateTemplateStructure(broken, inputs)).toThrow(UnknownTemplateTokenError);
  });

  it("rejects invalid inputs", () => {
    expect(() => generateTemplateStructure(tinyTemplate, { ...inputs, drugSubstances: [] })).toThrow(InvalidDossierInputsError);
  });
});

describe("CDSCO template", () => {
  it.each(APPLICATION_TYPES)("generates a complete Template Structure for %s", (applicationType) => {
    const plan = generateTemplateStructure(cdscoTemplate, { ...inputs, applicationType });
    expect(codes(plan).filter((code) => code.startsWith("M"))).toEqual(["M1", "M2", "M3", "M4", "M5"]);
    // Two drug substances × 3.2.S, two strengths × 3.2.P.
    expect(codes(plan).filter((code) => code === "3.2.S")).toHaveLength(2);
    expect(codes(plan).filter((code) => code === "3.2.P")).toHaveLength(2);
    // Codes are unique among siblings (repeats differ by key, not code-within-parent).
    const siblingKeys = plan.sections.map((s) => `${s.parentKey}|${s.code}|${s.title}`);
    expect(new Set(siblingKeys).size).toBe(siblingKeys.length);
  });

  it("keeps Module 4 and 5 lean for a drug already approved in India", () => {
    const plan = generateTemplateStructure(cdscoTemplate, inputs);
    expect(codes(plan)).toContain("5.3.1.2");
    expect(codes(plan)).not.toContain("4.2.3");
    expect(codes(plan)).not.toContain("5.3.5");
  });

  it("includes nonclinical and clinical study Sections for a new drug", () => {
    const plan = generateTemplateStructure(cdscoTemplate, { ...inputs, applicationType: "new_drug" });
    expect(codes(plan)).toEqual(expect.arrayContaining(["4.2.3", "5.3.5", "2.6.6"]));
  });

  it("pre-fills Module 1 from the inputs", () => {
    const plan = generateTemplateStructure(cdscoTemplate, inputs);
    expect(textOf(plan, "1.1")).toContain("Applicant Co");
    expect(textOf(plan, "1.4.2")).toContain("Site One");
    expect(findSectionByCode(plan, "1.1").documents[0].status).toBe("drafted");
  });
});
