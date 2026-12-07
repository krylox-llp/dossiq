import { sql, type SQL } from "drizzle-orm";
import {
  boolean,
  check,
  foreignKey,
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
import { DOCUMENT_KINDS } from "@/domain/document";
import { DOCUMENT_ACTIONS, DOCUMENT_STATUSES, ROLES } from "@/domain/documentStatus";
import {
  APPLICATION_TYPES,
  FORMATS,
  TARGET_AUTHORITIES,
  type DrugSubstance,
  type Organisation,
} from "@/domain/dossier";
import type { DraftContent } from "@/domain/draftContent";

/**
 * Every content table carries sandbox_id so repositories can scope every query
 * by it, and so idle-sandbox clean-up is a single cascading delete.
 */

/**
 * CHECK constraint restricting a text column to a domain enum. The values are
 * compile-time constants from the domain, so inlining them is safe.
 */
function enumCheck(name: string, column: PgColumn, values: readonly string[]) {
  const literals = values.map((value) => `'${value.replace(/'/g, "''")}'`).join(", ");
  return check(name, sql`${column} in (${sql.raw(literals)})` as SQL);
}

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const sandboxes = pgTable("sandboxes", {
  id: uuid("id").primaryKey(),
  createdAt: createdAt(),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
  seedingStartedAt: timestamp("seeding_started_at", { withTimezone: true }),
  seededAt: timestamp("seeded_at", { withTimezone: true }),
});

const sandboxId = () =>
  uuid("sandbox_id")
    .notNull()
    .references(() => sandboxes.id, { onDelete: "cascade" });

export const dossiers = pgTable(
  "dossiers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sandboxId: sandboxId(),
    productName: text("product_name").notNull(),
    dosageForm: text("dosage_form").notNull(),
    strengths: jsonb("strengths").$type<string[]>().notNull(),
    drugSubstances: jsonb("drug_substances").$type<DrugSubstance[]>().notNull(),
    applicant: jsonb("applicant").$type<Organisation>().notNull(),
    manufacturingSite: jsonb("manufacturing_site").$type<Organisation>().notNull(),
    targetAuthority: text("target_authority", { enum: TARGET_AUTHORITIES }).notNull(),
    applicationType: text("application_type", { enum: APPLICATION_TYPES }).notNull(),
    format: text("format", { enum: FORMATS }).notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    index("dossiers_sandbox_idx").on(table.sandboxId),
    enumCheck("dossiers_target_authority_valid", table.targetAuthority, TARGET_AUTHORITIES),
    enumCheck("dossiers_application_type_valid", table.applicationType, APPLICATION_TYPES),
    enumCheck("dossiers_format_valid", table.format, FORMATS),
  ],
);

export const sections = pgTable(
  "sections",
  {
    id: uuid("id").primaryKey(),
    sandboxId: sandboxId(),
    dossierId: uuid("dossier_id")
      .notNull()
      .references(() => dossiers.id, { onDelete: "cascade" }),
    parentId: uuid("parent_id").references((): AnyPgColumn => sections.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    title: text("title").notNull(),
    position: integer("position").notNull(),
    required: boolean("required").notNull(),
    notApplicable: boolean("not_applicable").notNull().default(false),
    notApplicableJustification: text("not_applicable_justification"),
  },
  (table) => [
    index("sections_dossier_idx").on(table.sandboxId, table.dossierId),
    check(
      "sections_not_applicable_justified",
      sql`not ${table.notApplicable} or coalesce(length(trim(${table.notApplicableJustification})), 0) > 0`,
    ),
  ],
);

export const libraryDocuments = pgTable(
  "library_documents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sandboxId: sandboxId(),
    title: text("title").notNull(),
    category: text("category").notNull(),
    createdAt: createdAt(),
  },
  (table) => [index("library_documents_sandbox_idx").on(table.sandboxId)],
);

export const libraryDocumentVersions = pgTable(
  "library_document_versions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sandboxId: sandboxId(),
    libraryDocumentId: uuid("library_document_id").notNull(),
    versionNumber: integer("version_number").notNull(),
    fileName: text("file_name").notNull(),
    storagePath: text("storage_path").notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    unique("library_document_versions_number_uq").on(table.libraryDocumentId, table.versionNumber),
    foreignKey({
      columns: [table.libraryDocumentId],
      foreignColumns: [libraryDocuments.id],
      name: "library_document_versions_document_fk",
    }).onDelete("cascade"),
  ],
);

export const documents = pgTable(
  "documents",
  {
    id: uuid("id").primaryKey(),
    sandboxId: sandboxId(),
    sectionId: uuid("section_id")
      .notNull()
      .references(() => sections.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    position: integer("position").notNull(),
    kind: text("kind", { enum: DOCUMENT_KINDS }).notNull(),
    status: text("status", { enum: DOCUMENT_STATUSES }).notNull(),
    draftContent: jsonb("draft_content").$type<DraftContent>(),
    uploadFileName: text("upload_file_name"),
    uploadStoragePath: text("upload_storage_path"),
    /** A link is pinned to one version; newer versions are flagged, never followed. */
    libraryDocumentVersionId: uuid("library_document_version_id"),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("documents_section_idx").on(table.sandboxId, table.sectionId),
    enumCheck("documents_kind_valid", table.kind, DOCUMENT_KINDS),
    enumCheck("documents_status_valid", table.status, DOCUMENT_STATUSES),
    foreignKey({
      columns: [table.libraryDocumentVersionId],
      foreignColumns: [libraryDocumentVersions.id],
      name: "documents_library_version_fk",
    }).onDelete("restrict"),
    check(
      "documents_kind_payload",
      sql`(${table.kind} = 'draft' and ${table.draftContent} is not null)
        or (${table.kind} = 'upload' and ${table.uploadStoragePath} is not null and ${table.uploadFileName} is not null)
        or (${table.kind} = 'library_link' and ${table.libraryDocumentVersionId} is not null)`,
    ),
  ],
);

export const documentStatusChanges = pgTable(
  "document_status_changes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sandboxId: sandboxId(),
    documentId: uuid("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    fromStatus: text("from_status", { enum: DOCUMENT_STATUSES }).notNull(),
    toStatus: text("to_status", { enum: DOCUMENT_STATUSES }).notNull(),
    action: text("action", { enum: DOCUMENT_ACTIONS }).notNull(),
    role: text("role", { enum: ROLES }).notNull(),
    supersedesApproval: boolean("supersedes_approval").notNull().default(false),
    changedAt: timestamp("changed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("document_status_changes_document_idx").on(table.sandboxId, table.documentId),
    enumCheck("document_status_changes_from_valid", table.fromStatus, DOCUMENT_STATUSES),
    enumCheck("document_status_changes_to_valid", table.toStatus, DOCUMENT_STATUSES),
    enumCheck("document_status_changes_action_valid", table.action, DOCUMENT_ACTIONS),
    enumCheck("document_status_changes_role_valid", table.role, ROLES),
  ],
);

export interface CommentAnchor {
  readonly from: number;
  readonly to: number;
  readonly quote: string;
}

export const comments = pgTable(
  "comments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sandboxId: sandboxId(),
    documentId: uuid("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    role: text("role", { enum: ROLES }).notNull(),
    body: text("body").notNull(),
    anchor: jsonb("anchor").$type<CommentAnchor>(),
    resolved: boolean("resolved").notNull().default(false),
    createdAt: createdAt(),
  },
  (table) => [
    index("comments_document_idx").on(table.sandboxId, table.documentId),
    enumCheck("comments_role_valid", table.role, ROLES),
  ],
);
