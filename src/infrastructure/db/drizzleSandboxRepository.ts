import { and, eq, isNull, lt, or, sql } from "drizzle-orm";
import type { SandboxRepository } from "@/application/ports";
import type { SandboxId } from "@/domain/ids";
import type { Database } from "./client";
import { dossiers, libraryDocuments, sandboxes } from "./schema";

/** A seeding attempt older than this is assumed to have crashed and may be retried. */
const SEEDING_LEASE = sql`interval '2 minutes'`;

export class DrizzleSandboxRepository implements SandboxRepository {
  constructor(private readonly db: Database) {}

  async recordVisit(sandboxId: SandboxId): Promise<void> {
    await this.db
      .insert(sandboxes)
      .values({ id: sandboxId })
      .onConflictDoUpdate({ target: sandboxes.id, set: { lastSeenAt: sql`now()` } });
  }

  async tryStartSeeding(sandboxId: SandboxId): Promise<boolean> {
    const claimed = await this.db
      .update(sandboxes)
      .set({ seedingStartedAt: sql`now()` })
      .where(
        and(
          eq(sandboxes.id, sandboxId),
          isNull(sandboxes.seededAt),
          or(isNull(sandboxes.seedingStartedAt), lt(sandboxes.seedingStartedAt, sql`now() - ${SEEDING_LEASE}`)),
        ),
      )
      .returning({ id: sandboxes.id });
    return claimed.length === 1;
  }

  async clearContent(sandboxId: SandboxId): Promise<void> {
    // Dossiers first: their Documents pin Library versions (ON DELETE RESTRICT).
    await this.db.transaction(async (tx) => {
      await tx.delete(dossiers).where(eq(dossiers.sandboxId, sandboxId));
      await tx.delete(libraryDocuments).where(eq(libraryDocuments.sandboxId, sandboxId));
    });
  }

  async markSeeded(sandboxId: SandboxId): Promise<void> {
    await this.db.update(sandboxes).set({ seededAt: sql`now()` }).where(eq(sandboxes.id, sandboxId));
  }
}
