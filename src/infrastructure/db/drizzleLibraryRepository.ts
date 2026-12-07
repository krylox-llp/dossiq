import { and, asc, desc, eq } from "drizzle-orm";
import type { LibraryDocumentSummary, LibraryRepository, NewLibraryDocument } from "@/application/ports";
import {
  asLibraryDocumentId,
  asLibraryDocumentVersionId,
  type LibraryDocumentId,
  type LibraryDocumentVersionId,
  type SandboxId,
} from "@/domain/ids";
import type { Database } from "./client";
import { libraryDocuments, libraryDocumentVersions } from "./schema";

export class DrizzleLibraryRepository implements LibraryRepository {
  constructor(private readonly db: Database) {}

  async addDocument(
    sandboxId: SandboxId,
    document: NewLibraryDocument,
  ): Promise<{ libraryDocumentId: LibraryDocumentId; libraryDocumentVersionId: LibraryDocumentVersionId }> {
    return this.db.transaction(async (tx) => {
      const [libraryDocument] = await tx
        .insert(libraryDocuments)
        .values({ sandboxId, title: document.title, category: document.category })
        .returning({ id: libraryDocuments.id });
      const [version] = await tx
        .insert(libraryDocumentVersions)
        .values({
          sandboxId,
          libraryDocumentId: libraryDocument.id,
          versionNumber: 1,
          fileName: document.fileName,
          storagePath: document.storagePath,
        })
        .returning({ id: libraryDocumentVersions.id });
      return {
        libraryDocumentId: asLibraryDocumentId(libraryDocument.id),
        libraryDocumentVersionId: asLibraryDocumentVersionId(version.id),
      };
    });
  }

  async listSummaries(sandboxId: SandboxId): Promise<LibraryDocumentSummary[]> {
    const rows = await this.db
      .selectDistinctOn([libraryDocuments.id], {
        id: libraryDocuments.id,
        title: libraryDocuments.title,
        category: libraryDocuments.category,
        latestVersionNumber: libraryDocumentVersions.versionNumber,
        libraryDocumentVersionId: libraryDocumentVersions.id,
        fileName: libraryDocumentVersions.fileName,
      })
      .from(libraryDocuments)
      .innerJoin(
        libraryDocumentVersions,
        and(
          eq(libraryDocumentVersions.libraryDocumentId, libraryDocuments.id),
          eq(libraryDocumentVersions.sandboxId, sandboxId),
        ),
      )
      .where(eq(libraryDocuments.sandboxId, sandboxId))
      .orderBy(asc(libraryDocuments.id), desc(libraryDocumentVersions.versionNumber));

    return rows
      .map((row) => ({
        ...row,
        id: asLibraryDocumentId(row.id),
        libraryDocumentVersionId: asLibraryDocumentVersionId(row.libraryDocumentVersionId),
      }))
      .sort((a, b) => a.title.localeCompare(b.title));
  }
}
