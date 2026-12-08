/**
 * The dashboard's view of an organisation's work. Plain data, no framework
 * imports; it becomes the database schema once mock data is replaced.
 */

import type { DocumentStatus } from "../documentStatus";
import type { TargetAuthority } from "../dossier";

export type { DocumentStatus, TargetAuthority };

export const CTD_MODULES = [1, 2, 3, 4, 5] as const;
export type CtdModule = (typeof CTD_MODULES)[number];

export const CTD_MODULE_TITLES: Record<CtdModule, string> = {
  1: "Administrative information",
  2: "Summaries",
  3: "Quality",
  4: "Nonclinical",
  5: "Clinical",
};

export const MEMBER_ROLES = ["admin", "author", "reviewer"] as const;
export type MemberRole = (typeof MEMBER_ROLES)[number];

export interface Organisation {
  readonly id: string;
  readonly name: string;
}

export interface Member {
  readonly id: string;
  readonly name: string;
  readonly role: MemberRole;
}

/** One Document slot in a Dossier's CTD structure. */
export interface DossierDocument {
  readonly id: string;
  readonly sectionCode: string;
  readonly title: string;
  readonly module: CtdModule;
  readonly required: boolean;
  readonly status: DocumentStatus;
  readonly unresolvedPlaceholders: number;
  /** When the Document last changed status or content. */
  readonly updatedAt: Date;
}

export interface Dossier {
  readonly id: string;
  readonly productName: string;
  readonly dosageForm: string;
  readonly strengths: readonly string[];
  readonly targetAuthority: TargetAuthority;
  readonly memberIds: readonly string[];
  readonly documents: readonly DossierDocument[];
}

export const ACTIVITY_ACTIONS = [
  "drafted",
  "submitted_for_review",
  "changes_requested",
  "approved",
  "generated",
  "uploaded",
  "linked",
] as const;
export type ActivityAction = (typeof ACTIVITY_ACTIONS)[number];

/** Who did something: a team member, or the AI Assistant. */
export type Actor = { readonly kind: "member"; readonly memberId: string } | { readonly kind: "assistant" };

export interface ActivityEvent {
  readonly id: string;
  readonly actor: Actor;
  readonly action: ActivityAction;
  readonly dossierId: string;
  readonly documentId: string;
  readonly at: Date;
}

/** Everything the dashboard needs about one organisation, as loaded from a source. */
export interface DashboardSnapshot {
  readonly organisation: Organisation;
  readonly members: readonly Member[];
  readonly dossiers: readonly Dossier[];
  readonly activity: readonly ActivityEvent[];
}
