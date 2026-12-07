import { z } from "zod";

/**
 * Configuration for the demo session cookies. Edge-safe (no Node APIs), so
 * middleware can use it. Validated on first use, not at build time.
 */
const sessionEnvSchema = z.object({
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET must be at least 32 characters"),
  DEMO_PASSCODE: z.string().min(1, "DEMO_PASSCODE must be set"),
});

export type SessionEnv = z.infer<typeof sessionEnvSchema>;

let cached: SessionEnv | null = null;

export function sessionEnv(): SessionEnv {
  cached ??= sessionEnvSchema.parse({
    SESSION_SECRET: process.env.SESSION_SECRET,
    DEMO_PASSCODE: process.env.DEMO_PASSCODE,
  });
  return cached;
}
