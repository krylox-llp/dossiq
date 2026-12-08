import { describe, expect, it } from "vitest";
import type { AccessRequest, AccessRequestInput, Member } from "@/domain/access/access";
import { AccessControl, NotAnAdminError, type AccessRepository, type EmailMessage } from "./access";
import { NotFoundError } from "./dossiers";

class InMemoryAccess implements AccessRepository {
  readonly members = new Map<string, Member>();
  readonly saved: AccessRequest[] = [];
  async member(email: string) {
    return this.members.get(email) ?? null;
  }
  async addMember(member: Member) {
    this.members.set(member.email, { email: member.email, name: member.name, role: member.role });
  }
  async recentPendingRequests(email: string, since: Date) {
    return this.saved.filter((r) => r.email === email && r.status === "pending" && r.createdAt >= since).length;
  }
  async saveRequest(input: AccessRequestInput) {
    const request: AccessRequest = { ...input, id: `req-${this.saved.length + 1}`, status: "pending", createdAt: new Date(), decidedAt: null, decidedBy: null };
    this.saved.push(request);
    return request;
  }
  async request(id: string) {
    return this.saved.find((r) => r.id === id) ?? null;
  }
  async requests() {
    return [...this.saved];
  }
  async decide(id: string, status: "approved" | "rejected", decidedBy: string) {
    const index = this.saved.findIndex((r) => r.id === id);
    this.saved[index] = { ...this.saved[index], status, decidedBy, decidedAt: new Date() };
  }
}

const INPUT: AccessRequestInput = { name: "Anita Rao", email: "  Anita@Pharma.Example ", company: "Pharma Ltd", phone: null, companyType: "manufacturer", message: "CDSCO filings" };

function setup() {
  const repo = new InMemoryAccess();
  repo.members.set("admin@krylox.example", { email: "admin@krylox.example", name: "Admin", role: "admin" });
  const sent: EmailMessage[] = [];
  const access = new AccessControl(repo, { send: async (m) => void sent.push(m) }, { organisationId: "org", notifyEmail: "team@krylox.example" });
  return { repo, sent, access };
}

describe("AccessControl", () => {
  it("records a request, notifies the team (reply-to the requester) and confirms to the requester", async () => {
    const { repo, sent, access } = setup();
    await expect(access.requestAccess(INPUT)).resolves.toBe("received");
    expect(repo.saved[0].email).toBe("anita@pharma.example");
    expect(sent.map((m) => m.to)).toEqual(["team@krylox.example", "anita@pharma.example"]);
    expect(sent[0].replyTo).toBe("anita@pharma.example");
    expect(sent[0].text).toContain("Pharma Ltd (Manufacturer)");
  });

  it("doesn't resend for a repeat within a day or for existing members", async () => {
    const { sent, access } = setup();
    await access.requestAccess(INPUT);
    await expect(access.requestAccess(INPUT)).resolves.toBe("already-pending");
    await expect(access.requestAccess({ ...INPUT, email: "ADMIN@krylox.example" })).resolves.toBe("already-member");
    expect(sent).toHaveLength(2);
  });

  it("escapes request details in the HTML email", async () => {
    const { sent, access } = setup();
    await access.requestAccess({ ...INPUT, name: "<script>x</script>" });
    expect(sent[0].html).not.toContain("<script>");
    expect(sent[0].html).toContain("&lt;script&gt;");
  });

  it("lets only admins review; approval adds a member and emails the invitation", async () => {
    const { repo, sent, access } = setup();
    await access.requestAccess(INPUT);
    await expect(access.requests("anita@pharma.example")).rejects.toThrow(NotAnAdminError);
    await access.approve("Admin@Krylox.example", "req-1", "https://dossiq.example/login");
    expect(await access.isMember("ANITA@pharma.example")).toBe(true);
    expect(repo.saved[0]).toMatchObject({ status: "approved", decidedBy: "admin@krylox.example" });
    expect(sent.at(-1)).toMatchObject({ to: "anita@pharma.example", subject: "You’re invited to Dossiq" });
    expect(sent.at(-1)!.html).toContain('href="https://dossiq.example/login"');
  });

  it("rejects without emailing, and reports unknown requests", async () => {
    const { repo, sent, access } = setup();
    await access.requestAccess(INPUT);
    await access.reject("admin@krylox.example", "req-1");
    expect(repo.saved[0].status).toBe("rejected");
    expect(sent).toHaveLength(2);
    expect(await access.isMember("anita@pharma.example")).toBe(false);
    await expect(access.approve("admin@krylox.example", "nope", "x")).rejects.toThrow(NotFoundError);
  });
});
