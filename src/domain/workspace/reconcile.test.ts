import { describe, expect, it } from "vitest";
import type { NewDossierInputs } from "../dossier";
import { cdscoTemplate } from "../templates";
import { generateTemplateStructure, type RepeatKeys } from "../templateStructure/generateTemplateStructure";
import { matchPlanKeys, reconcileStructure, StructureMismatchError, type StoredSection } from "./reconcile";
import { classifyPlan } from "./workspace";

const BASE: NewDossierInputs = {
  product: { name: "Paracetamol 500 mg Tablets", dosageForm: "Tablet", strengths: ["250 mg", "500 mg"] },
  drugSubstances: [
    { name: "Paracetamol", manufacturer: "API Co" },
    { name: "Caffeine", manufacturer: "Other Co" },
  ],
  applicant: { name: "Applicant Ltd", address: "Mumbai" },
  manufacturingSite: { name: "Plant 1", address: "Baddi" },
  targetAuthority: "CDSCO",
  applicationType: "approved_drug",
  format: "CTD",
};
const KEYS: RepeatKeys = { drugSubstances: ["para", "caff"], strengths: ["s250", "s500"] };

const plan = (inputs: NewDossierInputs, keys: RepeatKeys) => classifyPlan(generateTemplateStructure(cdscoTemplate, inputs, keys));

/** Stores a plan as if it had been created, optionally marking documents as worked on. */
function store(inputs: NewDossierInputs, keys: RepeatKeys, worked: (code: string, key: string) => boolean = () => false): StoredSection[] {
  return plan(inputs, keys).map(({ section, kind }, index) => ({
    id: `sec-${index}`,
    planKey: section.key,
    code: section.code,
    title: section.title,
    kind,
    document: kind === "draft" ? { id: `doc-${index}`, status: worked(section.code, section.key) ? "drafted" : "empty", source: "draft", editedByUser: worked(section.code, section.key) } : null,
  }));
}

describe("reconcileStructure", () => {
  it("changes nothing structural when the details are the same", () => {
    const change = reconcileStructure(store(BASE, KEYS), plan(BASE, KEYS));
    expect(change.add).toEqual([]);
    expect(change.remove).toEqual([]);
  });

  it("removes only the removed substance's sections, keeping the other substance's work", () => {
    const stored = store(BASE, KEYS, (_code, key) => key.includes("#caff"));
    const next = plan({ ...BASE, drugSubstances: [BASE.drugSubstances[1]] }, { ...KEYS, drugSubstances: ["caff"] });
    const change = reconcileStructure(stored, next);
    expect(change.add).toEqual([]);
    expect(change.remove.length).toBeGreaterThan(0);
    expect(change.remove.every((section) => !section.hasContent)).toBe(true); // Paracetamol's sections were untouched
    expect(change.keep.some((section) => section.planKey.includes("#caff"))).toBe(true);
  });

  it("adds sections for a new strength and flags removed sections that hold work", () => {
    const stored = store(BASE, KEYS, (_code, key) => key.includes("#s250"));
    const next = plan({ ...BASE, product: { ...BASE.product, strengths: ["500 mg", "1000 mg"] } }, { ...KEYS, strengths: ["s500", "s1000"] });
    const change = reconcileStructure(stored, next);
    expect(change.add.length).toBeGreaterThan(0);
    expect(change.add.every((section) => section.planKey.includes("#s1000"))).toBe(true);
    expect(change.add.find((section) => section.code === "3.2.P")?.title).toContain("1000 mg");
    expect(change.remove.some((section) => section.hasContent)).toBe(true);
  });

  it("retitles kept sections when a substance is renamed, without removing anything", () => {
    const next = plan(
      { ...BASE, drugSubstances: [{ name: "Acetaminophen", manufacturer: "API Co" }, BASE.drugSubstances[1]] },
      KEYS,
    );
    const change = reconcileStructure(store(BASE, KEYS), next);
    expect(change.add).toEqual([]);
    expect(change.remove).toEqual([]);
    expect(change.keep.find((section) => section.planKey.endsWith("3.2.S#para"))?.title).toContain("Acetaminophen");
  });

  it("refreshes generated documents nobody edited, but never edited ones", () => {
    const stored = store(BASE, KEYS, (code) => code === "1.2");
    const change = reconcileStructure(stored, plan({ ...BASE, product: { ...BASE.product, name: "Panadol Tablets" } }, KEYS));
    const cover = change.keep.find((section) => section.code === "1.1");
    expect(JSON.stringify(cover?.refresh?.draft.content)).toContain("Panadol Tablets");
    expect(change.keep.find((section) => section.code === "1.2")?.refresh).toBeNull();
  });
});

describe("matchPlanKeys", () => {
  it("recovers plan keys for sections stored without them, and refuses a different structure", () => {
    const planned = plan(BASE, { drugSubstances: ["0", "1"], strengths: ["0", "1"] });
    const ids = new Map(planned.map(({ section }, index) => [section.key, `sec-${index}`]));
    const stored = planned.map(({ section }) => ({
      id: ids.get(section.key)!,
      parentId: section.parentKey ? ids.get(section.parentKey)! : null,
      position: section.position,
      code: section.code,
    }));
    const keys = matchPlanKeys(stored, planned);
    expect(keys.size).toBe(planned.length);
    expect(keys.get(ids.get(planned[5].section.key)!)).toBe(planned[5].section.key);

    const fewer = plan({ ...BASE, drugSubstances: [BASE.drugSubstances[0]] }, { drugSubstances: ["0"], strengths: ["0", "1"] });
    expect(() => matchPlanKeys(stored, fewer)).toThrow(StructureMismatchError);
  });
});
