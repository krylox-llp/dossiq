import type { SandboxId } from "@/domain/ids";
import type { FileStorage, SandboxRepository, SandboxSeeder } from "./ports";
import { storagePaths } from "./storagePaths";

/**
 * Makes sure the visitor's sandbox exists and is seeded. Safe to call on every
 * request and concurrently: only the caller that wins tryStartSeeding seeds.
 * A seeding attempt that crashed is retried once its lease has expired; the
 * retry first removes whatever the failed attempt left behind, so seeding
 * converges without duplicates.
 */
export class EnsureSandbox {
  constructor(
    private readonly sandboxes: SandboxRepository,
    private readonly storage: FileStorage,
    private readonly seeder: SandboxSeeder,
  ) {}

  async execute(sandboxId: SandboxId): Promise<void> {
    await this.sandboxes.recordVisit(sandboxId);
    if (!(await this.sandboxes.tryStartSeeding(sandboxId))) return;
    await this.sandboxes.clearContent(sandboxId);
    await this.storage.deletePrefix(storagePaths.sandboxPrefix(sandboxId));
    await this.seeder.seed(sandboxId);
    await this.sandboxes.markSeeded(sandboxId);
  }
}
