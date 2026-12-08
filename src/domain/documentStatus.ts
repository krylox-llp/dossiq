/**
 * Document Status lifecycle (GLOSSARY: Document Status, Review, Author,
 * Reviewer). Pure state machine: who may move a Document from which status
 * to which.
 */

export const DOCUMENT_STATUSES = ["empty", "drafted", "in_review", "changes_requested", "approved"] as const;
export type DocumentStatus = (typeof DOCUMENT_STATUSES)[number];

export const DOCUMENT_STATUS_LABELS: Record<DocumentStatus, string> = {
  empty: "Empty",
  drafted: "Drafted",
  in_review: "In Review",
  changes_requested: "Changes Requested",
  approved: "Approved",
};

export const ROLES = ["author", "reviewer"] as const;
export type Role = (typeof ROLES)[number];

export const DOCUMENT_ACTIONS = ["edit", "submit_for_review", "approve", "request_changes"] as const;
export type DocumentAction = (typeof DOCUMENT_ACTIONS)[number];

interface TransitionRule {
  readonly from: readonly DocumentStatus[];
  readonly to: DocumentStatus;
  readonly role: Role;
}

const RULES: Record<DocumentAction, TransitionRule> = {
  // Editing an Approved Document sends it back to Drafted (the approval is
  // superseded); a Document under review is locked until the Reviewer acts.
  edit: { from: ["empty", "drafted", "changes_requested", "approved"], to: "drafted", role: "author" },
  submit_for_review: { from: ["drafted", "changes_requested"], to: "in_review", role: "author" },
  approve: { from: ["in_review"], to: "approved", role: "reviewer" },
  request_changes: { from: ["in_review"], to: "changes_requested", role: "reviewer" },
};

export interface StatusTransition {
  readonly from: DocumentStatus;
  readonly to: DocumentStatus;
  readonly action: DocumentAction;
  /** True when this transition discards an earlier approval. */
  readonly supersedesApproval: boolean;
}

export class StatusTransitionError extends Error {
  constructor(
    readonly action: DocumentAction,
    readonly status: DocumentStatus,
    readonly role: Role,
    reason: string,
  ) {
    super(`Cannot ${action} a ${status} Document as ${role}: ${reason}`);
    this.name = "StatusTransitionError";
  }
}

/** Why the transition is not allowed, or null if it is. */
function violation(status: DocumentStatus, action: DocumentAction, role: Role): string | null {
  const rule = RULES[action];
  if (rule.role !== role) return `only a ${rule.role} may do this`;
  if (!rule.from.includes(status)) return `allowed only from ${rule.from.join(", ")}`;
  return null;
}

export function transitionDocumentStatus(status: DocumentStatus, action: DocumentAction, role: Role): StatusTransition {
  const reason = violation(status, action, role);
  if (reason) throw new StatusTransitionError(action, status, role, reason);
  const to = RULES[action].to;
  return { from: status, to, action, supersedesApproval: status === "approved" && to !== "approved" };
}

export function canTransitionDocumentStatus(status: DocumentStatus, action: DocumentAction, role: Role): boolean {
  return violation(status, action, role) === null;
}
