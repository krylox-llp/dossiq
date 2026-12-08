/**
 * Invite-only access: people ask for access with a form; an admin approves the
 * request, which adds the person's email to the members list and invites them.
 * Only members may sign in.
 */

export const COMPANY_TYPES = ["manufacturer", "consultant", "other"] as const;
export type CompanyType = (typeof COMPANY_TYPES)[number];

export const COMPANY_TYPE_LABELS: Record<CompanyType, string> = {
  manufacturer: "Manufacturer",
  consultant: "Regulatory consultant",
  other: "Other",
};

export type AccessRequestStatus = "pending" | "approved" | "rejected";
export type MemberRole = "admin" | "member";

export interface AccessRequestInput {
  readonly name: string;
  readonly email: string;
  readonly company: string;
  readonly phone: string | null;
  readonly companyType: CompanyType;
  readonly message: string | null;
}

export interface AccessRequest extends AccessRequestInput {
  readonly id: string;
  readonly status: AccessRequestStatus;
  readonly createdAt: Date;
  readonly decidedAt: Date | null;
  readonly decidedBy: string | null;
}

export interface Member {
  readonly email: string;
  readonly name: string | null;
  readonly role: MemberRole;
}

/** Emails compare case-insensitively; they are stored lower-case. */
export function normaliseEmail(email: string): string {
  return email.trim().toLowerCase();
}
