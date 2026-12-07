import type { SupabaseClient } from "@supabase/supabase-js";
import type { FileStorage } from "@/application/ports";

const LIST_PAGE_SIZE = 100;
const REMOVE_BATCH_SIZE = 100;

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

  async deletePrefix(prefix: string): Promise<void> {
    await this.ensureBucket();
    const paths = await this.listFilesUnder(prefix.replace(/\/+$/, ""));
    for (let start = 0; start < paths.length; start += REMOVE_BATCH_SIZE) {
      const { error } = await this.supabase.storage.from(this.bucket).remove(paths.slice(start, start + REMOVE_BATCH_SIZE));
      if (error) throw new Error(`Storage delete failed under ${prefix}: ${describe(error)}`);
    }
  }

  /** Supabase lists one folder level at a time; folders come back with a null id. */
  private async listFilesUnder(folder: string): Promise<string[]> {
    const files: string[] = [];
    for (let offset = 0; ; offset += LIST_PAGE_SIZE) {
      const { data, error } = await this.supabase.storage
        .from(this.bucket)
        .list(folder, { limit: LIST_PAGE_SIZE, offset });
      if (error) throw new Error(`Storage list failed under ${folder}: ${describe(error)}`);
      for (const item of data) {
        const path = `${folder}/${item.name}`;
        if (item.id === null) files.push(...(await this.listFilesUnder(path)));
        else files.push(path);
      }
      if (data.length < LIST_PAGE_SIZE) return files;
    }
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
