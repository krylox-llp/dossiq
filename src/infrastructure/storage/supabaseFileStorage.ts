import type { SupabaseClient } from "@supabase/supabase-js";
import type { FileStorage } from "@/application/ports";

/**
 * Supabase Storage adapter. Uses a private bucket, accessed only from the
 * server with the service-role key; the bucket is created on first use.
 */
export class SupabaseFileStorage implements FileStorage {
  private bucketReady: Promise<void> | null = null;

  constructor(
    private readonly supabase: SupabaseClient,
    private readonly bucket: string,
  ) {}

  async put(path: string, bytes: Uint8Array, contentType: string): Promise<void> {
    await this.ensureBucket();
    const { error } = await this.supabase.storage.from(this.bucket).upload(path, bytes, { contentType, upsert: true });
    if (error) throw new Error(`Storage upload failed for ${path}: ${describe(error)}`);
  }

  private ensureBucket(): Promise<void> {
    this.bucketReady ??= (async () => {
      const { data, error: lookupError } = await this.supabase.storage.getBucket(this.bucket);
      if (data) return;
      if (lookupError && !/not found/i.test(lookupError.message)) {
        throw new Error(`Could not look up storage bucket ${this.bucket}: ${describe(lookupError)}`);
      }
      const { error } = await this.supabase.storage.createBucket(this.bucket, { public: false });
      if (error && !/already exists/i.test(error.message)) {
        throw new Error(`Could not create storage bucket ${this.bucket}: ${describe(error)}`);
      }
    })().catch((error: unknown) => {
      this.bucketReady = null;
      throw error;
    });
    return this.bucketReady;
  }
}

/** Supabase wraps network failures; surface the underlying cause. */
function describe(error: Error): string {
  const cause = (error as { originalError?: { cause?: unknown } }).originalError?.cause ?? error.cause;
  return cause instanceof Error ? `${error.message} (${cause.message})` : error.message;
}
