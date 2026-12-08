import {
  CTD_MODULES,
  type ActivityAction,
  type CtdModule,
  type DashboardSnapshot,
  type Dossier,
  type DossierDocument,
  type Member,
  type TargetAuthority,
} from "./model";

/**
 * Turns an organisation's snapshot into what the dashboard shows. All the
 * dashboard's rules live here: progress, stats, what needs attention and in
 * which order.
 */

export const ATTENTION_LIMIT = 5;
export const ACTIVITY_LIMIT = 6;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export interface DashboardStats {
  readonly activeDossiers: number;
  readonly documentsInReview: number;
  readonly changesRequested: number;
  readonly approvedThisWeek: number;
}

/** Share of required Documents that are approved; null when there are none. */
export type Progress = number | null;

export type DossierStage = "not_started" | "drafting" | "in_review" | "ready_to_compile";

export interface ModuleProgress {
  readonly module: CtdModule;
  readonly progress: Progress;
}

export interface DossierSummary {
  readonly id: string;
  readonly productName: string;
  readonly dosageForm: string;
  readonly strengths: readonly string[];
  readonly targetAuthority: TargetAuthority;
  readonly stage: DossierStage;
  readonly overallProgress: Progress;
  readonly modules: readonly ModuleProgress[];
  readonly memberCount: number;
  readonly updatedAt: Date | null;
}

/** Most urgent first. */
export const ATTENTION_KINDS = ["changes_requested", "review_requested", "unresolved_placeholders", "required_not_started"] as const;
export type AttentionKind = (typeof ATTENTION_KINDS)[number];

export interface AttentionItem {
  readonly kind: AttentionKind;
  readonly dossierId: string;
  readonly productName: string;
  /** Absent for dossier-level items (required_not_started). */
  readonly document?: { readonly id: string; readonly sectionCode: string; readonly title: string };
  /** Placeholders to resolve, or required Documents not started. */
  readonly count?: number;
  readonly since: Date;
}

export interface ActivityEntry {
  readonly id: string;
  readonly dossierId: string;
  readonly documentId: string;
  /** null when the AI Assistant acted. */
  readonly actorName: string | null;
  readonly action: ActivityAction;
  readonly productName: string;
  readonly sectionCode: string;
  readonly documentTitle: string;
  readonly at: Date;
}

export interface DashboardSummary {
  readonly organisationName: string;
  readonly stats: DashboardStats;
  readonly dossiers: readonly DossierSummary[];
  readonly attention: readonly AttentionItem[];
  readonly attentionTotal: number;
  readonly activity: readonly ActivityEntry[];
}

export function progressOf(documents: readonly DossierDocument[]): Progress {
  const required = documents.filter((document) => document.required);
  if (required.length === 0) return null;
  return required.filter((document) => document.status === "approved").length / required.length;
}

function stageOf(dossier: Dossier, overall: Progress): DossierStage {
  if (overall === 1) return "ready_to_compile";
  if (dossier.documents.some((document) => document.status === "in_review")) return "in_review";
  if (dossier.documents.every((document) => document.status === "empty")) return "not_started";
  return "drafting";
}

function latest(dates: readonly Date[]): Date | null {
  return dates.reduce<Date | null>((max, date) => (max === null || date > max ? date : max), null);
}

function summariseDossier(dossier: Dossier): DossierSummary {
  const overallProgress = progressOf(dossier.documents);
  const touched = dossier.documents.filter((document) => document.status !== "empty");
  return {
    id: dossier.id,
    productName: dossier.productName,
    dosageForm: dossier.dosageForm,
    strengths: dossier.strengths,
    targetAuthority: dossier.targetAuthority,
    stage: stageOf(dossier, overallProgress),
    overallProgress,
    modules: CTD_MODULES.map((module) => ({
      module,
      progress: progressOf(dossier.documents.filter((document) => document.module === module)),
    })),
    memberCount: dossier.memberIds.length,
    updatedAt: latest(touched.map((document) => document.updatedAt)),
  };
}

function attentionFor(dossier: Dossier): AttentionItem[] {
  const base = { dossierId: dossier.id, productName: dossier.productName };
  const items: AttentionItem[] = [];
  for (const document of dossier.documents) {
    const ref = { id: document.id, sectionCode: document.sectionCode, title: document.title };
    if (document.status === "changes_requested") {
      items.push({ ...base, kind: "changes_requested", document: ref, since: document.updatedAt });
    } else if (document.status === "in_review") {
      items.push({ ...base, kind: "review_requested", document: ref, since: document.updatedAt });
    } else if (document.status === "drafted" && document.unresolvedPlaceholders > 0) {
      items.push({
        ...base,
        kind: "unresolved_placeholders",
        document: ref,
        count: document.unresolvedPlaceholders,
        since: document.updatedAt,
      });
    }
  }

  // Only flag missing required work once a Dossier is under way; a brand-new one is all "missing".
  const notStarted = dossier.documents.filter((document) => document.required && document.status === "empty");
  const started = dossier.documents.some((document) => document.status !== "empty");
  if (started && notStarted.length > 0) {
    const since = latest(notStarted.map((document) => document.updatedAt)) ?? new Date(0);
    items.push({ ...base, kind: "required_not_started", count: notStarted.length, since });
  }
  return items;
}

/** Most urgent kind first; within a kind, the longest-waiting first. */
export function compareAttention(a: AttentionItem, b: AttentionItem): number {
  const byKind = ATTENTION_KINDS.indexOf(a.kind) - ATTENTION_KINDS.indexOf(b.kind);
  return byKind !== 0 ? byKind : a.since.getTime() - b.since.getTime();
}

function stats(snapshot: DashboardSnapshot, now: Date): DashboardStats {
  const documents = snapshot.dossiers.flatMap((dossier) => dossier.documents);
  const weekAgo = now.getTime() - WEEK_MS;
  return {
    activeDossiers: snapshot.dossiers.filter((dossier) => progressOf(dossier.documents) !== 1).length,
    documentsInReview: documents.filter((document) => document.status === "in_review").length,
    changesRequested: documents.filter((document) => document.status === "changes_requested").length,
    approvedThisWeek: snapshot.activity.filter(
      (event) => event.action === "approved" && event.at.getTime() > weekAgo && event.at <= now,
    ).length,
  };
}

function activityEntries(snapshot: DashboardSnapshot): ActivityEntry[] {
  const members = new Map<string, Member>(snapshot.members.map((member) => [member.id, member]));
  const dossiers = new Map(snapshot.dossiers.map((dossier) => [dossier.id, dossier]));

  return [...snapshot.activity]
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .flatMap((event): ActivityEntry[] => {
      const dossier = dossiers.get(event.dossierId);
      const document = dossier?.documents.find((candidate) => candidate.id === event.documentId);
      if (!dossier || !document) return [];
      return [
        {
          id: event.id,
          dossierId: dossier.id,
          documentId: document.id,
          actorName: event.actor.kind === "assistant" ? null : (members.get(event.actor.memberId)?.name ?? "Former member"),
          action: event.action,
          productName: dossier.productName,
          sectionCode: document.sectionCode,
          documentTitle: document.title,
          at: event.at,
        },
      ];
    })
    .slice(0, ACTIVITY_LIMIT);
}

export function summariseDashboard(snapshot: DashboardSnapshot, now: Date): DashboardSummary {
  const attention = snapshot.dossiers.flatMap(attentionFor).sort(compareAttention);
  const dossiers = snapshot.dossiers
    .map(summariseDossier)
    .sort((a, b) => (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0));

  return {
    organisationName: snapshot.organisation.name,
    stats: stats(snapshot, now),
    dossiers,
    attention: attention.slice(0, ATTENTION_LIMIT),
    attentionTotal: attention.length,
    activity: activityEntries(snapshot),
  };
}
