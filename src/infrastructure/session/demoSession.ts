import { sessionEnv, type SessionEnv } from "../config/sessionEnv";
import { asSandboxId, type SandboxId } from "@/domain/ids";
import { secretsMatch, sign, unsign } from "./signedValue";

/**
 * Demo session cookies: one proving the visitor entered the shared passcode,
 * one carrying their sandbox id. Both are signed; neither carries secrets.
 * Edge-safe (used by middleware).
 */

export const ACCESS_COOKIE = "drafty_access";
export const SANDBOX_COOKIE = "drafty_sandbox";

const ACCESS_GRANTED = "granted";
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 30,
};

/** Access tokens are signed with the passcode mixed in, so changing the passcode revokes them. */
function accessSecret({ SESSION_SECRET, DEMO_PASSCODE }: SessionEnv): string {
  return `${SESSION_SECRET}:${DEMO_PASSCODE}`;
}

export async function isCorrectPasscode(attempt: string): Promise<boolean> {
  const env = sessionEnv();
  return secretsMatch(env.SESSION_SECRET, attempt, env.DEMO_PASSCODE);
}

export async function issueAccessToken(): Promise<string> {
  return sign(accessSecret(sessionEnv()), ACCESS_GRANTED);
}

export async function hasAccess(token: string | undefined): Promise<boolean> {
  return (await unsign(accessSecret(sessionEnv()), token)) === ACCESS_GRANTED;
}

export async function issueSandboxToken(sandboxId: SandboxId): Promise<string> {
  return sign(sessionEnv().SESSION_SECRET, sandboxId);
}

/** The sandbox id carried by a valid sandbox cookie — the only place a SandboxId is minted. */
export async function readSandboxId(token: string | undefined): Promise<SandboxId | null> {
  const value = await unsign(sessionEnv().SESSION_SECRET, token);
  return value && UUID_PATTERN.test(value) ? asSandboxId(value) : null;
}

export function newSandboxId(): SandboxId {
  return asSandboxId(crypto.randomUUID());
}
