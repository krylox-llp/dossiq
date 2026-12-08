import { StatusTransitionError } from "@/domain/documentStatus";
import { describe, expect, it } from "vitest";
import type { NewDossierInputs } from "@/domain/dossier";
import { InvalidDossierInputsError } from "@/domain/dossier";
import { templateFor } from "@/domain/templates";
import { AskAssistant, CreateDossier, NotFoundError, OpenWorkspace, SaveDraft } from "./dossiers";
import type { AssistantRequest, DraftDocument } from "./ports";
import { InMemoryDossiers, TEST_ORG } from "./testing/inMemoryDossiers";

const ACTOR = { id: "00000000-0000-4000-8000-000000000001", name: "Priya Sharma" };
const ORG = TEST_ORG;

const INPUTS: NewDossierInputs = {
  product: { name: "Paracetamol 500 mg Tablets", dosageForm: "Film-coated tablet", strengths: ["500 mg"] },
  drugSubstances: [{ name: "Paracetamol", manufacturer: "Example API Ltd" }],
  applicant: { name: "Demo Pharma Pvt Ltd", address: "Mumbai" },
  manufacturingSite: { name: "Demo Pharma Plant 1", address: "Baddi" },
  targetAuthority: "CDSCO",
  applicationType: "approved_drug",
  format: "CTD",
};

function withDocument(status: DraftDocument["status"]) {
  const repo = new InMemoryDossiers();
  repo.addDocument({ id: "doc-1", status });
  return repo;
}

const DOC_WITH_TWO_PLACEHOLDERS = {
  type: "doc",
  content: [
    {
      type: "paragraph",
      content: [
        { type: "placeholder", attrs: { label: "colour" } },
        { type: "text", text: " tablets " },
        { type: "placeholder", attrs: { label: "shape" } },
      ],
    },
  ],
};

describe("CreateDossier", () => {
  it("stores the classified CTD structure for the product", async () => {
    const repo = new InMemoryDossiers();
    const id = await new CreateDossier(templateFor, repo).execute(ORG, ACTOR, INPUTS);
    expect(id).toBe("dossier-1");
    const [record] = repo.created;
    expect(record.organisationId).toBe(ORG);
    expect(record.sections.find((s) => s.section.code === "3.2.S")?.section.title).toContain("Paracetamol");
    expect(record.sections.filter((s) => s.kind === "draft").length).toBeGreaterThan(50);
  });

  it("rejects incomplete answers", async () => {
    const repo = new InMemoryDossiers();
    const inputs = { ...INPUTS, product: { ...INPUTS.product, name: " " } };
    await expect(new CreateDossier(templateFor, repo).execute(ORG, ACTOR, inputs)).rejects.toThrow(InvalidDossierInputsError);
    expect(repo.created).toEqual([]);
  });
});

describe("OpenWorkspace", () => {
  it("returns the workspace, or NotFound for another organisation", async () => {
    const open = new OpenWorkspace(new InMemoryDossiers());
    await expect(open.execute(ORG, "dossier-1")).resolves.toMatchObject({ dossier: { id: "dossier-1" } });
    await expect(open.execute("other-org", "dossier-1")).rejects.toThrow(NotFoundError);
  });
});

describe("SaveDraft", () => {
  it("moves an empty document to drafted, counts placeholders and records activity", async () => {
    const repo = withDocument("empty");
    const result = await new SaveDraft(repo).execute(ORG, ACTOR, "doc-1", DOC_WITH_TWO_PLACEHOLDERS);
    expect(result).toEqual({ status: "drafted", unresolvedPlaceholders: 2 });
    expect(repo.saved[0]).toMatchObject({ status: "drafted", activity: "drafted", actor: ACTOR });
  });

  it("does not record activity when an already drafted document is saved again", async () => {
    const repo = withDocument("drafted");
    await new SaveDraft(repo).execute(ORG, ACTOR, "doc-1", { type: "doc", content: [] });
    expect(repo.saved[0].activity).toBeNull();
  });

  it("refuses to edit a document in review", async () => {
    const repo = withDocument("in_review");
    await expect(new SaveDraft(repo).execute(ORG, ACTOR, "doc-1", { type: "doc" })).rejects.toThrow(StatusTransitionError);
    expect(repo.saved).toEqual([]);
  });

  it("refuses documents from another organisation and malformed content", async () => {
    const repo = withDocument("drafted");
    await expect(new SaveDraft(repo).execute("other-org", ACTOR, "doc-1", { type: "doc" })).rejects.toThrow(NotFoundError);
    await expect(new SaveDraft(repo).execute(ORG, ACTOR, "doc-1", { type: "nope" })).rejects.toThrow(/Invalid editor document/);
  });
});

describe("AskAssistant", () => {
  it("sends the trimmed prompt with the stored section and product, and rejects an empty prompt", async () => {
    const requests: AssistantRequest[] = [];
    const ask = new AskAssistant({ reply: async (request) => (requests.push(request), "ok") }, withDocument("drafted"));
    await expect(ask.execute(ORG, "doc-1", "  draft it  ")).resolves.toBe("ok");
    expect(requests).toEqual([
      { prompt: "draft it", sectionCode: "3.2.P.1", sectionTitle: "Description and composition", productName: "Paracetamol 500 mg Tablets" },
    ]);
    await expect(ask.execute(ORG, "doc-1", "   ")).rejects.toThrow(/empty/);
    await expect(ask.execute("other-org", "doc-1", "hi")).rejects.toThrow(NotFoundError);
  });
});
