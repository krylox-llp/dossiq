import { z } from "zod";

/**
 * Configuration for Supabase Auth. Edge-safe (no Node APIs), so middleware can
 * use it. Validated on first use, not at build time. NEXT_PUBLIC_* values are
 * inlined at build time; the publishable key is not a secret.
 */
const authEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1, "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY must be set (the project's publishable/anon key)"),
});

export interface AuthEnv {
  readonly supabaseUrl: string;
  readonly publishableKey: string;
}

let cached: AuthEnv | null = null;

export function authEnv(): AuthEnv {
  if (!cached) {
    // Each NEXT_PUBLIC_* variable must be read by its literal name so Next.js can inline it.
    const env = authEnvSchema.parse({
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    });
    cached = { supabaseUrl: env.NEXT_PUBLIC_SUPABASE_URL, publishableKey: env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY };
  }
  return cached;
}
