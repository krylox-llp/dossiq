import "server-only";
import type { SandboxId } from "@/domain/ids";
import { container } from "./container";
import { currentSandboxId } from "./session/currentSandbox";

/**
 * For server components and actions: the current visitor's sandbox id, after
 * making sure the sandbox exists and has been seeded.
 */
export async function requireReadySandbox(): Promise<SandboxId> {
  const sandboxId = await currentSandboxId();
  await container().ensureSandbox.execute(sandboxId);
  return sandboxId;
}
