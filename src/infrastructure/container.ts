import "server-only";
import { createClient } from "@supabase/supabase-js";
import { AccessControl } from "@/application/access";
import { DossierAdmin } from "@/application/dossierAdmin";
import { AskAssistant, CreateDossier, OpenWorkspace, SaveDraft } from "@/application/dossiers";
import { GetDashboard } from "@/application/getDashboard";
import { PdfDocuments } from "@/application/pdfDocuments";
import type { Organisation } from "@/domain/dashboard/model";
import { templateFor } from "@/domain/templates";
import { StubAssistant } from "./assistant/stubAssistant";
import { serverEnv } from "./config/serverEnv";
import { createDatabase } from "./db/client";
import { DrizzleDashboardSource } from "./db/drizzleDashboardSource";
import { DrizzleAccessRepository } from "./db/drizzleAccessRepository";
import { DrizzleDossierRepository } from "./db/drizzleDossierRepository";
import { LoggingMailer, ResendMailer } from "./email/resendMailer";
import { SafePdfFetcher } from "./net/safePdfFetcher";
import { SupabasePdfStorage } from "./storage/supabasePdfStorage";

/** Until organisations exist, every signed-in user belongs to this demo organisation. */
export const DEMO_ORGANISATION: Organisation = { id: "demo-org", name: "Demo Pharma Pvt Ltd" };

/** Composition root: the only place that knows which adapter backs which port. */
function buildContainer() {
  const env = serverEnv();
  const db = createDatabase(env.DATABASE_URL);
  const dossiers = new DrizzleDossierRepository(db);
  const storage = env.SUPABASE_SERVICE_ROLE_KEY
    ? new SupabasePdfStorage(
        createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } }),
        env.SUPABASE_STORAGE_BUCKET,
      )
    : null;
  return {
    getDashboard: new GetDashboard(new DrizzleDashboardSource(db, DEMO_ORGANISATION)),
    createDossier: new CreateDossier(templateFor, dossiers),
    openWorkspace: new OpenWorkspace(dossiers),
    saveDraft: new SaveDraft(dossiers),
    askAssistant: new AskAssistant(new StubAssistant(), dossiers),
    dossierAdmin: new DossierAdmin(templateFor, dossiers, storage),
    access: new AccessControl(
      new DrizzleAccessRepository(db),
      env.RESEND_API_KEY ? new ResendMailer(env.RESEND_API_KEY, env.RESEND_FROM_EMAIL) : new LoggingMailer(),
      { organisationId: DEMO_ORGANISATION.id, notifyEmail: env.ACCESS_REQUESTS_TO ?? emailAddressOf(env.RESEND_FROM_EMAIL) },
    ),
    /** Null until SUPABASE_SERVICE_ROLE_KEY (Storage) is set. */
    pdfDocuments: storage ? new PdfDocuments(dossiers, storage, new SafePdfFetcher()) : null,
  };
}

/** "Dossiq <hello@krylox.ai>" → "hello@krylox.ai". */
function emailAddressOf(from: string): string {
  return /<([^>]+)>/.exec(from)?.[1] ?? from;
}

export type Container = ReturnType<typeof buildContainer>;

// Cached on globalThis so dev hot-reloads reuse one connection pool.
const globalForContainer = globalThis as unknown as { dossiqContainer?: Container };

export function container(): Container {
  globalForContainer.dossiqContainer ??= buildContainer();
  return globalForContainer.dossiqContainer;
}
