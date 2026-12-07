import type { SandboxRepository, SandboxSeeder } from "./ports";

/**
 * Makes sure the visitor's sandbox exists and is seeded. Safe to call on every
 * request and concurrently: only the caller that wins tryStartSeeding seeds.
 * A seeding attempt that crashed is retried once its lease has expired.
 */
export class EnsureSandbox {
  constructor(
    private readonly sandboxes: SandboxRepository,
    private readonly seeder: SandboxSeeder,
  ) {}

  async execute(sandboxId: string): Promise<void> {
    await this.sandboxes.register(sandboxId);
    if (!(await this.sandboxes.tryStartSeeding(sandboxId))) return;
    await this.seeder.seed(sandboxId);
    await this.sandboxes.markSeeded(sandboxId);
  }
}
