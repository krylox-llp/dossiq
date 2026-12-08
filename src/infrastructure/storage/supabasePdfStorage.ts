import type { SupabaseClient } from "@supabase/supabase-js";
import type { PdfStorage, UploadTarget } from "@/application/ports";

/** PDFs in a private Supabase Storage bucket (created on first use). */
export class SupabasePdfStorage implements PdfStorage {
  private bucketReady: Promise<void> | null = null;

  constructor(
    private readonly supabase: SupabaseClient,
    private readonly bucket: string,
  ) {}

  private ensureBucket(): Promise<void> {
    this.bucketReady ??= (async () => {
      const { data } = await this.supabase.storage.getBucket(this.bucket);
      if (data) return;
      const { error } = await this.supabase.storage.createBucket(this.bucket, { public: false });
      if (error && !/already exists/i.test(error.message)) throw error;
    })().catch((error: unknown) => {
      this.bucketReady = null;
      throw error;
    });
    return this.bucketReady;
  }

  async createUploadTarget(path: string): Promise<UploadTarget> {
    await this.ensureBucket();
    const { data, error } = await this.supabase.storage.from(this.bucket).createSignedUploadUrl(path);
    if (error || !data) throw error ?? new Error("No upload URL");
    return { bucket: this.bucket, path: data.path, token: data.token };
  }

  async download(path: string): Promise<Uint8Array> {
    const { data, error } = await this.supabase.storage.from(this.bucket).download(path);
    if (error || !data) throw error ?? new Error(`Missing file ${path}`);
    return new Uint8Array(await data.arrayBuffer());
  }

  async upload(path: string, bytes: Uint8Array): Promise<void> {
    await this.ensureBucket();
    const { error } = await this.supabase.storage.from(this.bucket).upload(path, bytes, { contentType: "application/pdf", upsert: false });
    if (error) throw error;
  }

  async remove(path: string): Promise<void> {
    await this.supabase.storage.from(this.bucket).remove([path]);
  }

  async removeFolder(prefix: string): Promise<void> {
    const folder = prefix.replace(/\/+$/, "");
    const storage = this.supabase.storage.from(this.bucket);
    const paths: string[] = [];
    const walk = async (path: string, depth: number) => {
      for (let offset = 0; ; offset += 1000) {
        const { data, error } = await storage.list(path, { limit: 1000, offset });
        if (error) throw error;
        for (const entry of data ?? []) {
          const child = `${path}/${entry.name}`;
          if (entry.id === null) {
            if (depth < 4) await walk(child, depth + 1); // a folder
          } else {
            paths.push(child);
          }
        }
        if (!data || data.length < 1000) break;
      }
    };
    await walk(folder, 0);
    for (let i = 0; i < paths.length; i += 1000) {
      const { error } = await storage.remove(paths.slice(i, i + 1000));
      if (error) throw error;
    }
  }

  async signedUrls(path: string, fileName: string, expiresInSeconds: number) {
    const storage = this.supabase.storage.from(this.bucket);
    const [view, download] = await Promise.all([
      storage.createSignedUrl(path, expiresInSeconds),
      storage.createSignedUrl(path, expiresInSeconds, { download: fileName }),
    ]);
    if (view.error || !view.data || download.error || !download.data) throw view.error ?? download.error ?? new Error("No signed URL");
    return { view: view.data.signedUrl, download: download.data.signedUrl };
  }
}
