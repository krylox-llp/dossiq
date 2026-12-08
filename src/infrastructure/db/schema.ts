import { sql, type SQL } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
  type AnyPgColumn,
  type PgColumn,
} from "drizzle-orm/pg-core";
import { ACTIVITY_ACTIONS } from "@/domain/dashboard/model";
import { DOCUMENT_SOURCES } from "@/domain/documents/pdf";
import { DOCUMENT_STATUSES } from "@/domain/documentStatus";
import {
  APPLICATION_TYPES,
  FORMATS,
  TARGET_AUTHORITIES,
  type DrugSubstance,
  type Organisation,
} from "@/domain/dossier";
import { SECTION_KINDS } from "@/domain/workspace/workspace";

/**
 * Every table is scoped by organisation (directly or through its dossier) and
 * has row-level security enabled with no policies: the publishable key cannot
 * reach these tables through the Data API; only the server's direct
 * connection can, and it scopes every query by organisation.
 */

/** CHECK constraint restricting a text column to a domain enum (compile-time constants, safe to inline). */
function enumCheck(name: string, column: PgColumn, values: readonly string[]) {
  const literals = values.map((value) => `'${value.replace(/'/g, "''")}'`).join(", ");
  return check(name, sql`${column} in (${sql.raw(literals)})` as SQL);
}

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const dossiers = pgTable(
  "dossiers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: text("organisation_id").notNull(),
    createdBy: uuid("created_by").notNull(),
    createdByName: text("created_by_name").notNull(),
    productName: text("product_name").notNull(),
    dosageForm: text("dosage_form").notNull(),
    strengths: jsonb("strengths").$type<string[]>().notNull(),
    drugSubstances: jsonb("drug_substances").$type<DrugSubstance[]>().notNull(),
    applicant: jsonb("applicant").$type<Organisation>().notNull(),
    manufacturingSite: jsonb("manufacturing_site").$type<Organisation>().notNull(),
    targetAuthority: text("target_authority", { enum: TARGET_AUTHORITIES }).notNull(),
    applicationType: text("application_type", { enum: APPLICATION_TYPES }).notNull(),
    format: text("format", { enum: FORMATS }).notNull(),
    /** Stable ids of the drug substances and strengths (null: positions, for Dossiers created before ids existed). */
    repeatKeys: jsonb("repeat_keys").$type<{ drugSubstances: string[]; strengths: string[] }>(),
    createdAt: createdAt(),
    /** Set when moved to the Trash; such Dossiers are hidden everywhere except the Trash. */
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    index("dossiers_organisation_idx").on(table.organisationId),
    enumCheck("dossiers_target_authority_valid", table.targetAuthority, TARGET_AUTHORITIES),
    enumCheck("dossiers_application_type_valid", table.applicationType, APPLICATION_TYPES),
    enumCheck("dossiers_format_valid", table.format, FORMATS),
  ],
).enableRLS();

export const sections = pgTable(
  "sections",
  {
    id: uuid("id").primaryKey(),
    dossierId: uuid("dossier_id")
      .notNull()
      .references(() => dossiers.id, { onDelete: "cascade" }),
    parentId: uuid("parent_id").references((): AnyPgColumn => sections.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    title: text("title").notNull(),
    position: integer("position").notNull(),
    required: boolean("required").notNull(),
    kind: text("kind", { enum: SECTION_KINDS }).notNull(),
    module: integer("module").notNull(),
    /** The Section's key in the Template Structure plan; matches Sections up when the Dossier's details change. */
    planKey: text("plan_key"),
  },
  (table) => [
    index("sections_dossier_idx").on(table.dossierId),
    unique("sections_plan_key_uq").on(table.dossierId, table.planKey),
    enumCheck("sections_kind_valid", table.kind, SECTION_KINDS),
    check("sections_module_valid", sql`${table.module} between 1 and 5`),
  ],
).enableRLS();

export const documents = pgTable(
  "documents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    dossierId: uuid("dossier_id")
      .notNull()
      .references(() => dossiers.id, { onDelete: "cascade" }),
    sectionId: uuid("section_id")
      .notNull()
      .unique("documents_section_uq")
      .references(() => sections.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    status: text("status", { enum: DOCUMENT_STATUSES }).notNull(),
    /** The written Draft: TipTap (ProseMirror) JSON. Kept even while a PDF is used. */
    content: jsonb("content").$type<unknown>().notNull(),
    /** Which content is the Document's: the written Draft, an uploaded PDF, or a PDF imported from a link. */
    source: text("source", { enum: DOCUMENT_SOURCES }).notNull().default("draft"),
    pdfStoragePath: text("pdf_storage_path"),
    pdfFileName: text("pdf_file_name"),
    /** Where an imported PDF was copied from. */
    pdfSourceUrl: text("pdf_source_url"),
    pdfSizeBytes: integer("pdf_size_bytes"),
    unresolvedPlaceholders: integer("unresolved_placeholders").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    updatedBy: uuid("updated_by"),
  },
  (table) => [
    index("documents_dossier_idx").on(table.dossierId),
    enumCheck("documents_status_valid", table.status, DOCUMENT_STATUSES),
    enumCheck("documents_source_valid", table.source, DOCUMENT_SOURCES),
    check(
      "documents_pdf_present",
      sql`${table.source} = 'draft' or (${table.pdfStoragePath} is not null and ${table.pdfFileName} is not null and ${table.pdfSizeBytes} is not null)`,
    ),
  ],
).enableRLS();

export const activityEvents = pgTable(
  "activity_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    dossierId: uuid("dossier_id")
      .notNull()
      .references(() => dossiers.id, { onDelete: "cascade" }),
    documentId: uuid("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    /** null when the AI Assistant acted. */
    actorId: uuid("actor_id"),
    actorName: text("actor_name"),
    action: text("action", { enum: ACTIVITY_ACTIONS }).notNull(),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("activity_events_dossier_idx").on(table.dossierId, table.at),
    enumCheck("activity_events_action_valid", table.action, ACTIVITY_ACTIONS),
  ],
).enableRLS();

export const ACCESS_REQUEST_STATUSES = ["pending", "approved", "rejected"] as const;
export const COMPANY_TYPES = ["manufacturer", "consultant", "other"] as const;
export const MEMBER_ROLES = ["admin", "member"] as const;

/** Requests from the landing page's “Request access” form. */
export const accessRequests = pgTable(
  "access_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    company: text("company").notNull(),
    phone: text("phone"),
    companyType: text("company_type", { enum: COMPANY_TYPES }).notNull(),
    message: text("message"),
    status: text("status", { enum: ACCESS_REQUEST_STATUSES }).notNull().default("pending"),
    createdAt: createdAt(),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    decidedBy: text("decided_by"),
  },
  (table) => [
    index("access_requests_status_idx").on(table.status, table.createdAt),
    index("access_requests_email_idx").on(table.email),
    enumCheck("access_requests_status_valid", table.status, ACCESS_REQUEST_STATUSES),
    enumCheck("access_requests_company_type_valid", table.companyType, COMPANY_TYPES),
  ],
).enableRLS();

/** Who may sign in (invite-only). Emails are stored lower-case. */
export const members = pgTable(
  "members",
  {
    email: text("email").primaryKey(),
    name: text("name"),
    organisationId: text("organisation_id").notNull(),
    role: text("role", { enum: MEMBER_ROLES }).notNull().default("member"),
    invitedAt: timestamp("invited_at", { withTimezone: true }).notNull().defaultNow(),
    invitedBy: text("invited_by"),
  },
  (table) => [enumCheck("members_role_valid", table.role, MEMBER_ROLES)],
).enableRLS();
