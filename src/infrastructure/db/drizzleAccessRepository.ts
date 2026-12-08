import { and, desc, eq, gte } from "drizzle-orm";
import type { AccessRepository } from "@/application/access";
import type { AccessRequest, AccessRequestInput, Member } from "@/domain/access/access";
import type { Database } from "./client";
import { accessRequests, members } from "./schema";

export class DrizzleAccessRepository implements AccessRepository {
  constructor(private readonly db: Database) {}

  async member(email: string): Promise<Member | null> {
    const [row] = await this.db.select({ email: members.email, name: members.name, role: members.role }).from(members).where(eq(members.email, email));
    return row ?? null;
  }

  async addMember(member: Member & { organisationId: string; invitedBy: string }): Promise<void> {
    await this.db
      .insert(members)
      .values({ email: member.email, name: member.name, role: member.role, organisationId: member.organisationId, invitedBy: member.invitedBy })
      .onConflictDoNothing({ target: members.email });
  }

  async recentPendingRequests(email: string, since: Date): Promise<number> {
    const rows = await this.db
      .select({ id: accessRequests.id })
      .from(accessRequests)
      .where(and(eq(accessRequests.email, email), eq(accessRequests.status, "pending"), gte(accessRequests.createdAt, since)));
    return rows.length;
  }

  async saveRequest(input: AccessRequestInput): Promise<AccessRequest> {
    const [row] = await this.db.insert(accessRequests).values(input).returning();
    return row;
  }

  async request(id: string): Promise<AccessRequest | null> {
    const [row] = await this.db.select().from(accessRequests).where(eq(accessRequests.id, id));
    return row ?? null;
  }

  async requests(): Promise<AccessRequest[]> {
    return this.db.select().from(accessRequests).orderBy(desc(accessRequests.createdAt)).limit(200);
  }

  async decide(id: string, status: "approved" | "rejected", decidedBy: string): Promise<void> {
    await this.db.update(accessRequests).set({ status, decidedBy, decidedAt: new Date() }).where(eq(accessRequests.id, id));
  }
}
