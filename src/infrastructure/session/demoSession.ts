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

interface SessionConfig {
  readonly secret: string;
  readonly passcode: string;
}

function sessionConfig(): SessionConfig {
  const secret = process.env.SESSION_SECRET;
  const passcode = process.env.DEMO_PASSCODE;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET must be set to at least 32 characters");
  if (!passcode) throw new Error("DEMO_PASSCODE must be set");
  return { secret, passcode };
}

/** Access tokens are signed with the passcode mixed in, so changing the passcode revokes them. */
function accessSecret({ secret, passcode }: SessionConfig): string {
  return `${secret}:${passcode}`;
}

export async function isCorrectPasscode(attempt: string): Promise<boolean> {
  const config = sessionConfig();
  return secretsMatch(config.secret, attempt, config.passcode);
}

export async function issueAccessToken(): Promise<string> {
  return sign(accessSecret(sessionConfig()), ACCESS_GRANTED);
}

export async function hasAccess(token: string | undefined): Promise<boolean> {
  return (await unsign(accessSecret(sessionConfig()), token)) === ACCESS_GRANTED;
}

export async function issueSandboxToken(sandboxId: string): Promise<string> {
  return sign(sessionConfig().secret, sandboxId);
}

export async function readSandboxId(token: string | undefined): Promise<string | null> {
  const value = await unsign(sessionConfig().secret, token);
  return value && UUID_PATTERN.test(value) ? value : null;
}

/** Only same-site relative paths are allowed as post-login redirects. */
export function safeRedirectPath(next: string | null | undefined): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}
