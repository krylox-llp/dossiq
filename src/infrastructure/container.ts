import "server-only";
import { createClient } from "@supabase/supabase-js";
import { CreateDossier } from "@/application/createDossier";
import { SeedDemoSandbox } from "@/application/demo/seedDemoSandbox";
import { EnsureSandbox } from "@/application/ensureSandbox";
import { GetSandboxOverview } from "@/application/sandboxOverview";
import { templateFor } from "@/domain/templates";
import { serverEnv } from "./config/serverEnv";
import { createDatabase } from "./db/client";
import { DrizzleDossierRepository } from "./db/drizzleDossierRepository";
import { DrizzleLibraryRepository } from "./db/drizzleLibraryRepository";
import { DrizzleSandboxRepository } from "./db/drizzleSandboxRepository";
import { PdfLibDemoCertificateRenderer } from "./pdf/pdfLibDemoCertificateRenderer";
import { SupabaseFileStorage } from "./storage/supabaseFileStorage";

/** Composition root: the only place that knows which adapter backs which port. */
function buildContainer() {
  const env = serverEnv();
  const db = createDatabase(env.DATABASE_URL);
  const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const sandboxes = new DrizzleSandboxRepository(db);
  const dossiers = new DrizzleDossierRepository(db);
  const library = new DrizzleLibraryRepository(db);
  const storage = new SupabaseFileStorage(supabase, env.SUPABASE_STORAGE_BUCKET);
  const seeder = new SeedDemoSandbox(templateFor, dossiers, library, storage, new PdfLibDemoCertificateRenderer());

  return {
    ensureSandbox: new EnsureSandbox(sandboxes, storage, seeder),
    createDossier: new CreateDossier(templateFor, dossiers),
    getSandboxOverview: new GetSandboxOverview(dossiers, library),
  };
}

export type Container = ReturnType<typeof buildContainer>;

// Cached on globalThis so dev hot-reloads reuse one connection pool.
const globalForContainer = globalThis as unknown as { draftyContainer?: Container };

export function container(): Container {
  globalForContainer.draftyContainer ??= buildContainer();
  return globalForContainer.draftyContainer;
}
