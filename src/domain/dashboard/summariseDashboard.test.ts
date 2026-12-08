import { describe, expect, it } from "vitest";
import type { ActivityEvent, DashboardSnapshot, Dossier, DossierDocument, DocumentStatus } from "./model";
import { ATTENTION_LIMIT, progressOf, summariseDashboard } from "./summariseDashboard";

const NOW = new Date("2026-12-08T10:00:00Z");
const hoursAgo = (hours: number) => new Date(NOW.getTime() - hours * 3_600_000);

let nextId = 0;
function doc(overrides: Partial<DossierDocument> & { status: DocumentStatus }): DossierDocument {
  nextId += 1;
  return {
    id: `doc-${nextId}`,
    sectionCode: `3.2.P.${nextId}`,
    title: `Document ${nextId}`,
    module: 3,
    required: true,
    unresolvedPlaceholders: 0,
    updatedAt: hoursAgo(1),
    ...overrides,
  };
}

function dossier(id: string, documents: DossierDocument[], overrides: Partial<Dossier> = {}): Dossier {
  return {
    id,
    productName: `Product ${id}`,
    dosageForm: "Tablet",
    strengths: ["500 mg"],
    targetAuthority: "CDSCO",
    memberIds: ["m1"],
    documents,
    ...overrides,
  };
}

function snapshot(dossiers: Dossier[], activity: ActivityEvent[] = []): DashboardSnapshot {
  return {
    organisation: { id: "org", name: "Demo Pharma" },
    members: [{ id: "m1", name: "Priya Sharma", role: "reviewer" }],
    dossiers,
    activity,
  };
}

describe("progressOf", () => {
  it("counts approved required documents only", () => {
    expect(
      progressOf([
        doc({ status: "approved" }),
        doc({ status: "drafted" }),
        doc({ status: "in_review" }),
        doc({ status: "approved", required: false }),
      ]),
    ).toBeCloseTo(1 / 3);
  });

  it("is null when nothing is required", () => {
    expect(progressOf([doc({ status: "approved", required: false })])).toBeNull();
    expect(progressOf([])).toBeNull();
  });
});

describe("summariseDashboard", () => {
  it("reports per-module and overall progress, and the stage", () => {
    const summary = summariseDashboard(
      snapshot([
        dossier("a", [
          doc({ status: "approved", module: 1 }),
          doc({ status: "approved", module: 3 }),
          doc({ status: "in_review", module: 3 }),
        ]),
      ]),
      NOW,
    );
    const [only] = summary.dossiers;
    expect(only.overallProgress).toBeCloseTo(2 / 3);
    expect(only.modules.find((m) => m.module === 1)?.progress).toBe(1);
    expect(only.modules.find((m) => m.module === 3)?.progress).toBe(0.5);
    expect(only.modules.find((m) => m.module === 4)?.progress).toBeNull();
    expect(only.stage).toBe("in_review");
  });

  it.each([
    ["not_started", [doc({ status: "empty" })]],
    ["drafting", [doc({ status: "drafted" }), doc({ status: "empty" })]],
    ["ready_to_compile", [doc({ status: "approved" }), doc({ status: "empty", required: false })]],
  ] as const)("derives the %s stage", (stage, documents) => {
    expect(summariseDashboard(snapshot([dossier("a", [...documents])]), NOW).dossiers[0].stage).toBe(stage);
  });

  it("counts stats; a fully approved dossier is not active; approvals older than a week are excluded", () => {
    const inReview = doc({ status: "in_review" });
    const summary = summariseDashboard(
      snapshot(
        [
          dossier("a", [inReview, doc({ status: "changes_requested" }), doc({ status: "changes_requested" })]),
          dossier("done", [doc({ status: "approved" })]),
        ],
        [
          { id: "e1", actor: { kind: "member", memberId: "m1" }, action: "approved", dossierId: "a", documentId: inReview.id, at: hoursAgo(2) },
          { id: "e2", actor: { kind: "member", memberId: "m1" }, action: "approved", dossierId: "a", documentId: inReview.id, at: hoursAgo(24 * 8) },
        ],
      ),
      NOW,
    );
    expect(summary.stats).toEqual({ activeDossiers: 1, documentsInReview: 1, changesRequested: 2, approvedThisWeek: 1 });
  });

  it("ranks attention by urgency, then longest waiting", () => {
    const summary = summariseDashboard(
      snapshot([
        dossier("a", [
          doc({ status: "drafted", unresolvedPlaceholders: 4, updatedAt: hoursAgo(50) }),
          doc({ status: "in_review", updatedAt: hoursAgo(2) }),
          doc({ status: "in_review", updatedAt: hoursAgo(30) }),
          doc({ status: "changes_requested", updatedAt: hoursAgo(1) }),
          doc({ status: "empty" }),
          doc({ status: "drafted" }), // no placeholders: nothing to flag
        ]),
      ]),
      NOW,
    );
    expect(summary.attention.map((item) => [item.kind, item.count])).toEqual([
      ["changes_requested", undefined],
      ["review_requested", undefined],
      ["review_requested", undefined],
      ["unresolved_placeholders", 4],
      ["required_not_started", 1],
    ]);
    expect(summary.attention[1].since).toEqual(hoursAgo(30));
  });

  it("does not flag missing work on a dossier that has not started", () => {
    const summary = summariseDashboard(snapshot([dossier("new", [doc({ status: "empty" })])]), NOW);
    expect(summary.attention).toEqual([]);
  });

  it("caps attention items but reports the total", () => {
    const documents = Array.from({ length: ATTENTION_LIMIT + 3 }, () => doc({ status: "in_review" }));
    const summary = summariseDashboard(snapshot([dossier("a", documents)]), NOW);
    expect(summary.attention).toHaveLength(ATTENTION_LIMIT);
    expect(summary.attentionTotal).toBe(ATTENTION_LIMIT + 3);
  });

  it("lists activity newest first with actor names, and the Assistant as null", () => {
    const target = doc({ status: "drafted" });
    const summary = summariseDashboard(
      snapshot(
        [dossier("a", [target])],
        [
          { id: "old", actor: { kind: "member", memberId: "m1" }, action: "drafted", dossierId: "a", documentId: target.id, at: hoursAgo(5) },
          { id: "new", actor: { kind: "assistant" }, action: "generated", dossierId: "a", documentId: target.id, at: hoursAgo(1) },
          { id: "orphan", actor: { kind: "assistant" }, action: "generated", dossierId: "gone", documentId: "x", at: hoursAgo(0) },
        ],
      ),
      NOW,
    );
    expect(summary.activity.map((entry) => [entry.id, entry.actorName])).toEqual([
      ["new", null],
      ["old", "Priya Sharma"],
    ]);
  });

  it("orders dossiers by most recently updated", () => {
    const summary = summariseDashboard(
      snapshot([
        dossier("stale", [doc({ status: "drafted", updatedAt: hoursAgo(48) })]),
        dossier("fresh", [doc({ status: "drafted", updatedAt: hoursAgo(1) })]),
        dossier("untouched", [doc({ status: "empty" })]),
      ]),
      NOW,
    );
    expect(summary.dossiers.map((d) => d.id)).toEqual(["fresh", "stale", "untouched"]);
  });
});
