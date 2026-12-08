import { z } from "zod";

/** Server-only configuration, validated on first use (not at build time). */
const serverEnvSchema = z.object({
  DATABASE_URL: z.string().url("DATABASE_URL must be the Supabase transaction pooler URL (port 6543)"),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  /** Secret key for Storage (PDF documents). Optional: without it, PDFs can't be added. */
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
  SUPABASE_STORAGE_BUCKET: z.string().min(1).default("documents"),
  /** Resend, for access-request and invitation emails. Without a key, emails are logged instead. */
  RESEND_API_KEY: z.string().min(1).optional(),
  RESEND_FROM_EMAIL: z.string().min(3).default("hello@krylox.ai"),
  /** Where new access requests are sent (defaults to the sender address). */
  ACCESS_REQUESTS_TO: z.string().email().optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cached: ServerEnv | null = null;

export function serverEnv(): ServerEnv {
  cached ??= serverEnvSchema.parse({
    DATABASE_URL: process.env.DATABASE_URL,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY || undefined,
    SUPABASE_STORAGE_BUCKET: process.env.SUPABASE_STORAGE_BUCKET || undefined,
    RESEND_API_KEY: process.env.RESEND_API_KEY || undefined,
    RESEND_FROM_EMAIL: process.env.RESEND_FROM_EMAIL || undefined,
    ACCESS_REQUESTS_TO: process.env.ACCESS_REQUESTS_TO || undefined,
  });
  return cached;
}
