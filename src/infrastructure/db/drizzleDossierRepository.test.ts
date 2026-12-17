import { describe, expect, it } from "vitest";
import type { NewDossierRecord } from "@/application/ports";
import { countPlaceholders } from "@/domain/draftContent";
import type { NewDossierInputs } from "@/domain/dossier";
import { cdscoTemplate } from "@/domain/templates";
import { defaultRepeatKeys, generateTemplateStructure } from "@/domain/templateStructure/generateTemplateStructure";
import { findSectionByCode } from "@/domain/templateStructure/plan";
import { reconcileStructure, type StoredSection } from "@/domain/workspace/reconcile";
import { classifyPlan } from "@/domain/workspace/workspace";
import type { Database } from "./client";
import { DrizzleDossierRepository } from "./drizzleDossierRepository";
import { documents } from "./schema";

const ORGANISATION = "org-1";
const DOSSIER = "11111111-1111-4111-8111-111111111111";

const inputs: NewDossierInputs = {
  product: { name: "Paracetamol 500 mg Tablets", dosageForm: "Tablets", strengths: ["500 mg"] },
  drugSubstances: [{ name: "Paracetamol", manufacturer: "Acme Pharma Pvt Ltd" }],
  applicant: { name: "Applicant Co", address: "Plot 12, Industrial Area" },
  manufacturingSite: { name: "Site One", address: "Plot 12, Industrial Area" },
  targetAuthority: "CDSCO",
  applicationType: "approved_drug",
  format: "CTD",
};

/** A Database stand-in that records the rows and statements the repository writes. */
function recordingDb() {
  const inserts: { table: unknown; rows: Record<string, unknown>[] }[] = [];
  const statements: unknown[] = [];
  const tx = {
    insert: (table: unknown) => ({
      values: (rows: Record<string, unknown> | Record<string, unknown>[]) => {
        inserts.push({ table, rows: Array.isArray(rows) ? rows : [rows] });
        return Object.assign(Promise.resolve([]), { returning: async () => [{ id: DOSSIER }] });
      },
    }),
    select: () => ({ from: () => ({ where: async () => [{ id: DOSSIER }] }) }),
    update: () => ({ set: () => ({ where: async () => [] }) }),
    delete: () => ({ where: async () => [] }),
    execute: async (statement: unknown) => {
      statements.push(statement);
      return [];
    },
  };
  return {
    db: { transaction: async (work: (client: typeof tx) => Promise<unknown>) => work(tx) } as unknown as Database,
    inserted: (table: unknown) => inserts.filter((entry) => entry.table === table).flatMap((entry) => entry.rows),
    statements,
  };
}

/** Every param and string-chunk value inside a drizzle statement. */
function chunksOf(node: unknown, found: unknown[] = []): unknown[] {
  if (Array.isArray(node)) {
    for (const child of node) chunksOf(child, found);
    return found;
  }
  if (typeof node !== "object" || node === null) return found;
  const chunk = node as { value?: unknown; queryChunks?: unknown[] };
  if (!Array.isArray(chunk.queryChunks)) {
    if (Array.isArray(chunk.value)) found.push(...chunk.value);
    else if (chunk.value !== undefined) found.push(chunk.value);
    return found;
  }
  for (const child of chunk.queryChunks) {
    if (child !== null && typeof child === "object") chunksOf(child, found);
    else if (child !== undefined) found.push(child);
  }
  return found;
}

function plan() {
  return generateTemplateStructure(cdscoTemplate, inputs, defaultRepeatKeys(inputs));
}

function coverLetterPlaceholders(structure: ReturnType<typeof plan>): number {
  const draft = findSectionByCode(structure, "1.1").documents[0];
  return draft.kind === "draft" ? countPlaceholders(draft.content) : 0;
}

describe("DrizzleDossierRepository placeholder counts", () => {
  it("stores the count parsed from each generated Draft when a Dossier is created", async () => {
    const { db, inserted } = recordingDb();
    const structure = plan();
    const record: NewDossierRecord = {
      organisationId: ORGANISATION,
      createdBy: { id: "user-1", name: "Jagadeesh" },
      inputs,
      repeatKeys: defaultRepeatKeys(inputs),
      sections: classifyPlan(structure),
    };

    await new DrizzleDossierRepository(db).create(record);

    const rows = inserted(documents);
    const expectedCount = structure.sections.flatMap((section) => section.documents.filter((document) => document.kind === "draft")).length;
    expect(rows).toHaveLength(expectedCount);
    for (const row of rows) expect(row.unresolvedPlaceholders).toBe(countPlaceholders(row.content));

    const coverLetter = rows.find((row) => row.title === "Cover letter")!;
    expect(coverLetterPlaceholders(structure)).toBeGreaterThan(0);
    expect(coverLetter).toMatchObject({ status: "drafted", unresolvedPlaceholders: coverLetterPlaceholders(structure) });
  });

  it("stores the count again when an edit regenerates Documents nobody has edited", async () => {
    const { db, statements } = recordingDb();
    const structure = plan();
    const classified = classifyPlan(structure);
    const stored: StoredSection[] = classified.map(({ section, kind }) => ({
      id: `sec-${section.key}`,
      planKey: section.key,
      code: section.code,
      title: section.title,
      kind,
      document: section.documents.some((document) => document.kind === "draft")
        ? { id: `doc-${section.key}`, status: "drafted", source: "draft", editedByUser: false }
        : null,
    }));
    const change = reconcileStructure(stored, classified);
    expect(change.keep.some((section) => section.refresh)).toBe(true);

    await new DrizzleDossierRepository(db).applyEdit(ORGANISATION, DOSSIER, {
      inputs,
      repeatKeys: defaultRepeatKeys(inputs),
      change,
    });

    const refresh = statements.find((statement) =>
      chunksOf(statement).some((value) => typeof value === "string" && value.includes("unresolved_placeholders")),
    );
    expect(refresh).toBeDefined();
    const counts = chunksOf(refresh).filter((value): value is number => typeof value === "number");
    expect(coverLetterPlaceholders(structure)).toBeGreaterThan(0);
    expect(counts).toContain(coverLetterPlaceholders(structure));
  });
});
