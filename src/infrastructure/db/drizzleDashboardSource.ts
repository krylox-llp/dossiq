import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import type { DashboardSource } from "@/application/getDashboard";
import type { CtdModule, DashboardSnapshot, Member, Organisation } from "@/domain/dashboard/model";
import type { Database } from "./client";
import { activityEvents, documents, dossiers, sections } from "./schema";

const ACTIVITY_WINDOW = 200;

/** Builds the dashboard snapshot from stored Dossiers, Documents and activity. */
export class DrizzleDashboardSource implements DashboardSource {
  constructor(
    private readonly db: Database,
    private readonly organisation: Organisation,
  ) {}

  async snapshot(organisationId: string): Promise<DashboardSnapshot> {
    if (organisationId !== this.organisation.id) throw new Error(`Unknown organisation ${organisationId}`);

    const dossierRows = await this.db
      .select({
        id: dossiers.id,
        productName: dossiers.productName,
        dosageForm: dossiers.dosageForm,
        strengths: dossiers.strengths,
        targetAuthority: dossiers.targetAuthority,
        createdBy: dossiers.createdBy,
        createdByName: dossiers.createdByName,
      })
      .from(dossiers)
      .where(and(eq(dossiers.organisationId, organisationId), isNull(dossiers.deletedAt)));
    if (dossierRows.length === 0) return { organisation: this.organisation, members: [], dossiers: [], activity: [] };

    const dossierIds = dossierRows.map((dossier) => dossier.id);
    const [documentRows, eventRows] = await Promise.all([
      this.db
        .select({
          id: documents.id,
          dossierId: documents.dossierId,
          status: documents.status,
          unresolvedPlaceholders: documents.unresolvedPlaceholders,
          updatedAt: documents.updatedAt,
          updatedBy: documents.updatedBy,
          sectionCode: sections.code,
          title: sections.title,
          module: sections.module,
          required: sections.required,
        })
        .from(documents)
        .innerJoin(sections, eq(sections.id, documents.sectionId))
        .where(inArray(documents.dossierId, dossierIds)),
      this.db
        .select()
        .from(activityEvents)
        .where(inArray(activityEvents.dossierId, dossierIds))
        .orderBy(desc(activityEvents.at))
        .limit(ACTIVITY_WINDOW),
    ]);

    const members = new Map<string, Member>();
    for (const dossier of dossierRows) members.set(dossier.createdBy, { id: dossier.createdBy, name: dossier.createdByName, role: "author" });
    for (const event of eventRows) {
      if (event.actorId) members.set(event.actorId, { id: event.actorId, name: event.actorName ?? "Team member", role: "author" });
    }

    return {
      organisation: this.organisation,
      members: [...members.values()],
      dossiers: dossierRows.map((dossier) => {
        const own = documentRows.filter((document) => document.dossierId === dossier.id);
        const memberIds = new Set([dossier.createdBy, ...own.flatMap((d) => (d.updatedBy ? [d.updatedBy] : []))]);
        return {
          id: dossier.id,
          productName: dossier.productName,
          dosageForm: dossier.dosageForm,
          strengths: dossier.strengths,
          targetAuthority: dossier.targetAuthority,
          memberIds: [...memberIds],
          documents: own.map((document) => ({
            id: document.id,
            sectionCode: document.sectionCode,
            title: document.title,
            module: document.module as CtdModule,
            required: document.required,
            status: document.status,
            unresolvedPlaceholders: document.unresolvedPlaceholders,
            updatedAt: document.updatedAt,
          })),
        };
      }),
      activity: eventRows.map((event) => ({
        id: event.id,
        actor: event.actorId ? { kind: "member" as const, memberId: event.actorId } : { kind: "assistant" as const },
        action: event.action,
        dossierId: event.dossierId,
        documentId: event.documentId,
        at: event.at,
      })),
    };
  }
}
