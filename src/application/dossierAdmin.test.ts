import { describe, expect, it } from "vitest";
import type { NewDossierInputs } from "@/domain/dossier";
import { templateFor } from "@/domain/templates";
import { ConfirmationMismatchError, DossierAdmin, EditNeedsConfirmationError, type EditAnswers } from "./dossierAdmin";
import { CreateDossier, NotFoundError } from "./dossiers";
import type { PdfStorage } from "./ports";
import { InMemoryDossiers, TEST_ORG } from "./testing/inMemoryDossiers";

const ACTOR = { id: "00000000-0000-4000-8000-000000000001", name: "Priya Sharma" };
const INPUTS: NewDossierInputs = {
  product: { name: "Paracetamol Tablets", dosageForm: "Tablet", strengths: ["250 mg", "500 mg"] },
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

async function setup() {
  const repo = new InMemoryDossiers();
  let next = 0;
  const keys = () => `k${++next}`;
  const id = await new CreateDossier(templateFor, repo, keys).execute(TEST_ORG, ACTOR, INPUTS);
  const removed: string[] = [];
  const storage = { removeFolder: async (prefix: string) => void removed.push(prefix) } as unknown as PdfStorage;
  return { repo, id, removed, admin: new DossierAdmin(templateFor, repo, storage, () => "new1") };
}

/** Edit answers keeping all current items (keys k1,k2 = substances; k3,k4 = strengths). */
const answers = (inputs: NewDossierInputs, substanceKeys: (string | null)[], strengthKeys: (string | null)[]): EditAnswers => ({
  inputs,
  drugSubstanceKeys: substanceKeys,
  strengthKeys,
});

describe("DossierAdmin editing", () => {
  it("loads the details with their stable keys", async () => {
    const { admin, id } = await setup();
    await expect(admin.forEdit(TEST_ORG, id)).resolves.toEqual({ inputs: INPUTS, repeatKeys: { drugSubstances: ["k1", "k2"], strengths: ["k3", "k4"] } });
  });

  it("previews a rename as a pure retitle, and saves it", async () => {
    const { admin, id, repo } = await setup();
    const renamed = answers({ ...INPUTS, product: { ...INPUTS.product, name: "Panadol Tablets" } }, ["k1", "k2"], ["k3", "k4"]);
    const impact = await admin.previewEdit(TEST_ORG, id, renamed);
    expect(impact.added).toBe(0);
    expect(impact.removed).toEqual([]);
    expect(impact.refreshed).toBeGreaterThan(0);
    await admin.applyEdit(TEST_ORG, id, renamed, false);
    expect(repo.edits[0].inputs.product.name).toBe("Panadol Tablets");
  });

  it("adds sections for a new strength with a freshly issued key", async () => {
    const { admin, id, repo } = await setup();
    const more = answers({ ...INPUTS, product: { ...INPUTS.product, strengths: ["250 mg", "500 mg", "1000 mg"] } }, ["k1", "k2"], ["k3", "k4", null]);
    expect((await admin.previewEdit(TEST_ORG, id, more)).added).toBeGreaterThan(0);
    await admin.applyEdit(TEST_ORG, id, more, false);
    expect(repo.edits[0].repeatKeys.strengths).toEqual(["k3", "k4", "new1"]);
  });

  it("requires confirmation before removing sections that hold work", async () => {
    const { admin, id, repo } = await setup();
    const details = await repo.details(TEST_ORG, id);
    const caffeineDoc = details!.sections.find((s) => s.planKey?.includes("#k2") && s.kind === "draft")!;
    repo.work.set(caffeineDoc.planKey!, { status: "drafted", editedByUser: true });

    const fewer = answers({ ...INPUTS, drugSubstances: [INPUTS.drugSubstances[0]] }, ["k1"], ["k3", "k4"]);
    const impact = await admin.previewEdit(TEST_ORG, id, fewer);
    expect(impact.removed.filter((s) => s.hasContent).map((s) => s.code)).toEqual([caffeineDoc.code]);
    await expect(admin.applyEdit(TEST_ORG, id, fewer, false)).rejects.toThrow(EditNeedsConfirmationError);
    expect(repo.edits).toEqual([]);
    await admin.applyEdit(TEST_ORG, id, fewer, true);
    expect(repo.edits).toHaveLength(1);
  });

  it("finds and saves plan keys for dossiers stored without them", async () => {
    const repo = new InMemoryDossiers();
    const id = await new CreateDossier(templateFor, repo, (() => { let n = 0; return () => String(n++ % 2); })()).execute(TEST_ORG, ACTOR, INPUTS);
    repo.storePlanKeys = false;
    const admin = new DossierAdmin(templateFor, repo, null);
    // Created with position keys ("0","1"), as older Dossiers were.
    repo.created[0] = { ...repo.created[0], repeatKeys: { drugSubstances: ["0", "1"], strengths: ["0", "1"] } };
    await admin.previewEdit(TEST_ORG, id, answers(INPUTS, ["0", "1"], ["0", "1"]));
    expect(repo.savedPlanKeys.size).toBe(repo.created[0].sections.length);
  });

  it("refuses to edit a dossier in another organisation", async () => {
    const { admin, id } = await setup();
    await expect(admin.forEdit("other-org", id)).rejects.toThrow(NotFoundError);
  });
});

describe("DossierAdmin trash", () => {
  it("trashes, lists and restores", async () => {
    const { admin, id } = await setup();
    await admin.trash(TEST_ORG, id);
    expect((await admin.trashed(TEST_ORG)).map((d) => d.productName)).toEqual(["Paracetamol Tablets"]);
    await admin.restore(TEST_ORG, id);
    expect(await admin.trashed(TEST_ORG)).toEqual([]);
  });

  it("deletes permanently only from the trash, after typing the product name, and removes its PDFs", async () => {
    const { admin, id, repo, removed } = await setup();
    await expect(admin.deletePermanently(TEST_ORG, id, "Paracetamol Tablets")).rejects.toThrow(NotFoundError);
    await admin.trash(TEST_ORG, id);
    await expect(admin.deletePermanently(TEST_ORG, id, "paracetamol")).rejects.toThrow(ConfirmationMismatchError);
    await admin.deletePermanently(TEST_ORG, id, " Paracetamol Tablets ");
    expect(repo.permanentlyDeleted).toEqual([id]);
    expect(removed).toEqual([`dossiers/${id}/`]);
  });
});
