import { COMPANY_TYPE_LABELS, normaliseEmail, type AccessRequest, type AccessRequestInput, type Member } from "@/domain/access/access";
import { NotFoundError } from "./dossiers";

/** Invite-only access: requests from the landing page, approval by an admin, and the sign-in check. */

export interface AccessRepository {
  member(email: string): Promise<Member | null>;
  addMember(member: Member & { readonly organisationId: string; readonly invitedBy: string }): Promise<void>;
  /** Pending requests from this email made since `since` (to avoid duplicates and flooding). */
  recentPendingRequests(email: string, since: Date): Promise<number>;
  saveRequest(input: AccessRequestInput): Promise<AccessRequest>;
  request(id: string): Promise<AccessRequest | null>;
  requests(): Promise<AccessRequest[]>;
  decide(id: string, status: "approved" | "rejected", decidedBy: string): Promise<void>;
}

export interface EmailMessage {
  readonly to: string;
  readonly subject: string;
  readonly text: string;
  readonly html: string;
  readonly replyTo?: string;
}

export interface Mailer {
  send(message: EmailMessage): Promise<void>;
}

export class NotAnAdminError extends Error {
  constructor() {
    super("Only admins can review access requests");
    this.name = "NotAnAdminError";
  }
}

export type RequestOutcome = "received" | "already-member" | "already-pending";

const DUPLICATE_WINDOW_MS = 24 * 60 * 60 * 1000;

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);

const paragraphs = (lines: readonly string[]) => lines.map((line) => `<p>${escapeHtml(line)}</p>`).join("");

export class AccessControl {
  constructor(
    private readonly repository: AccessRepository,
    private readonly mailer: Mailer,
    private readonly options: { readonly organisationId: string; readonly notifyEmail: string },
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async isMember(email: string | null | undefined): Promise<boolean> {
    return Boolean(email && (await this.repository.member(normaliseEmail(email))));
  }

  async isAdmin(email: string | null | undefined): Promise<boolean> {
    return Boolean(email && (await this.repository.member(normaliseEmail(email)))?.role === "admin");
  }

  /** Records a request, tells the team, and confirms to the requester. Repeats within a day are not re-sent. */
  async requestAccess(input: AccessRequestInput): Promise<RequestOutcome> {
    const email = normaliseEmail(input.email);
    if (await this.repository.member(email)) return "already-member";
    const since = new Date(this.clock().getTime() - DUPLICATE_WINDOW_MS);
    if ((await this.repository.recentPendingRequests(email, since)) > 0) return "already-pending";

    const request = await this.repository.saveRequest({ ...input, email });
    await this.mailer.send({
      to: this.options.notifyEmail,
      replyTo: email,
      subject: `Dossiq access request: ${request.name}, ${request.company}`,
      text: [
        `${request.name} <${email}> asked for access to Dossiq.`,
        `Company: ${request.company} (${COMPANY_TYPE_LABELS[request.companyType]})`,
        `Phone: ${request.phone ?? "—"}`,
        `Message: ${request.message ?? "—"}`,
        "Review it in Dossiq under Access requests.",
      ].join("\n"),
      html: paragraphs([
        `${request.name} <${email}> asked for access to Dossiq.`,
        `Company: ${request.company} (${COMPANY_TYPE_LABELS[request.companyType]})`,
        `Phone: ${request.phone ?? "—"}`,
        `Message: ${request.message ?? "—"}`,
        "Review it in Dossiq under Access requests.",
      ]),
    });
    await this.mailer.send({
      to: email,
      subject: "We received your Dossiq access request",
      text: `Hi ${request.name},\n\nThanks for your interest in Dossiq. We review requests within one working day and will email you an invitation once your workspace is ready.\n\nThe Dossiq team`,
      html: paragraphs([
        `Hi ${request.name},`,
        "Thanks for your interest in Dossiq. We review requests within one working day and will email you an invitation once your workspace is ready.",
        "The Dossiq team",
      ]),
    });
    return "received";
  }

  async requests(adminEmail: string): Promise<AccessRequest[]> {
    await this.assertAdmin(adminEmail);
    return this.repository.requests();
  }

  /** Adds the requester as a member and emails them an invitation to sign in at `loginUrl`. */
  async approve(adminEmail: string, requestId: string, loginUrl: string): Promise<void> {
    await this.assertAdmin(adminEmail);
    const request = await this.repository.request(requestId);
    if (!request) throw new NotFoundError("Access request");
    if (request.status === "approved") return;

    await this.repository.addMember({
      email: request.email,
      name: request.name,
      role: "member",
      organisationId: this.options.organisationId,
      invitedBy: normaliseEmail(adminEmail),
    });
    await this.repository.decide(requestId, "approved", normaliseEmail(adminEmail));
    await this.mailer.send({
      to: request.email,
      subject: "You’re invited to Dossiq",
      text: `Hi ${request.name},\n\nYour Dossiq workspace is ready. Sign in with your Google account (${request.email}) at:\n${loginUrl}\n\nThe Dossiq team`,
      html: `${paragraphs([`Hi ${request.name},`, `Your Dossiq workspace is ready. Sign in with your Google account (${request.email}):`])}<p><a href="${escapeHtml(loginUrl)}">Sign in to Dossiq</a></p>${paragraphs(["The Dossiq team"])}`,
    });
  }

  async reject(adminEmail: string, requestId: string): Promise<void> {
    await this.assertAdmin(adminEmail);
    const request = await this.repository.request(requestId);
    if (!request) throw new NotFoundError("Access request");
    if (request.status !== "pending") return;
    await this.repository.decide(requestId, "rejected", normaliseEmail(adminEmail));
  }

  private async assertAdmin(email: string): Promise<void> {
    if (!(await this.isAdmin(email))) throw new NotAnAdminError();
  }
}
