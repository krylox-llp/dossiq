import "server-only";
import { cookies } from "next/headers";
import type { SandboxId } from "@/domain/ids";
import { SANDBOX_COOKIE, readSandboxId } from "./demoSession";

export class MissingSandboxError extends Error {
  constructor() {
    super("No valid sandbox cookie on this request; middleware should have issued one");
    this.name = "MissingSandboxError";
  }
}

/** The current visitor's sandbox id, as issued by middleware. */
export async function currentSandboxId(): Promise<SandboxId> {
  const sandboxId = await readSandboxId((await cookies()).get(SANDBOX_COOKIE)?.value);
  if (!sandboxId) throw new MissingSandboxError();
  return sandboxId;
}
