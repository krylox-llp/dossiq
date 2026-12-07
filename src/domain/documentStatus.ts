/**
 * Document Status lifecycle (GLOSSARY: Document Status, Review, Author,
 * Reviewer). Pure state machine: who may move a Document from which status
 * to which.
 */

export const DOCUMENT_STATUSES = ["empty", "drafted", "in_review", "changes_requested", "approved"] as const;
export type DocumentStatus = (typeof DOCUMENT_STATUSES)[number];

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

export function transitionDocumentStatus(status: DocumentStatus, action: DocumentAction, role: Role): StatusTransition {
  const rule = RULES[action];
  if (rule.role !== role) {
    throw new StatusTransitionError(action, status, role, `only a ${rule.role} may do this`);
  }
  if (!rule.from.includes(status)) {
    throw new StatusTransitionError(action, status, role, `allowed only from ${rule.from.join(", ")}`);
  }
  return { from: status, to: rule.to, action, supersedesApproval: status === "approved" && rule.to !== "approved" };
}

export function canTransition(status: DocumentStatus, action: DocumentAction, role: Role): boolean {
  const rule = RULES[action];
  return rule.role === role && rule.from.includes(status);
}
