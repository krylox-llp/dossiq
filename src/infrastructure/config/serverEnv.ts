import { z } from "zod";

/** Server-only configuration, validated on first use (not at build time). */
const serverEnvSchema = z.object({
  DATABASE_URL: z.string().url("DATABASE_URL must be the Supabase transaction pooler URL (port 6543)"),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  /** Secret key for Storage (PDF documents). Optional: without it, PDFs can't be added. */
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
  SUPABASE_STORAGE_BUCKET: z.string().min(1).default("documents"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cached: ServerEnv | null = null;

export function serverEnv(): ServerEnv {
  cached ??= serverEnvSchema.parse({
    DATABASE_URL: process.env.DATABASE_URL,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY || undefined,
    SUPABASE_STORAGE_BUCKET: process.env.SUPABASE_STORAGE_BUCKET || undefined,
  });
  return cached;
}
