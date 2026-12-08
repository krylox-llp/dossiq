import type { DocumentSource } from "../documents/pdf";
import type { DocumentStatus } from "../documentStatus";
import type { DraftContent } from "../draftContent";
import type { PlannedSection } from "../templateStructure/plan";
import type { CtdModule } from "../dashboard/model";
import type { ClassifiedSection, SectionKind } from "./workspace";

/**
 * Editing a Dossier's details regenerates its Template Structure; this works
 * out how to get from the stored Sections to the new plan, matching Sections
 * by plan key (stable across renames and reordering of repeated items).
 */

export interface StoredSection {
  readonly id: string;
  readonly planKey: string;
  readonly code: string;
  readonly title: string;
  readonly kind: SectionKind;
  readonly document: {
    readonly id: string;
    readonly status: DocumentStatus;
    readonly source: DocumentSource;
    /** False while the Document still holds only what Dossiq generated. */
    readonly editedByUser: boolean;
  } | null;
}

export interface PlacedSection {
  readonly planKey: string;
  readonly parentKey: string | null;
  readonly code: string;
  readonly title: string;
  readonly position: number;
  readonly required: boolean;
  readonly kind: SectionKind;
  readonly module: CtdModule;
}

export interface StartingDraft {
  readonly title: string;
  readonly content: DraftContent;
  readonly status: DocumentStatus;
}

export interface KeptSection extends PlacedSection {
  readonly sectionId: string;
  /** New generated content for a Document nobody has edited yet (e.g. a cover letter naming the product). */
  readonly refresh: { readonly documentId: string; readonly draft: StartingDraft } | null;
}

export interface AddedSection extends PlacedSection {
  readonly draft: StartingDraft | null;
}

export interface RemovedSection {
  readonly sectionId: string;
  readonly code: string;
  readonly title: string;
  /** True when removing it loses work: written text, a PDF, or any status past Empty. */
  readonly hasContent: boolean;
}

export interface StructureChange {
  readonly keep: readonly KeptSection[];
  readonly add: readonly AddedSection[];
  readonly remove: readonly RemovedSection[];
}

function placed({ section, kind, module }: ClassifiedSection): PlacedSection {
  return {
    planKey: section.key,
    parentKey: section.parentKey,
    code: section.code,
    title: section.title,
    position: section.position,
    required: section.required,
    kind,
    module,
  };
}

function startingDraft(section: PlannedSection): StartingDraft | null {
  const draft = section.documents.find((document) => document.kind === "draft");
  return draft && draft.kind === "draft" ? { title: draft.title, content: draft.content, status: draft.status } : null;
}

export function reconcileStructure(stored: readonly StoredSection[], next: readonly ClassifiedSection[]): StructureChange {
  const storedByKey = new Map(stored.map((section) => [section.planKey, section]));
  const matched = new Set<string>();
  const keep: KeptSection[] = [];
  const add: AddedSection[] = [];

  for (const entry of next) {
    const existing = storedByKey.get(entry.section.key);
    if (existing && existing.kind === entry.kind) {
      matched.add(existing.id);
      const draft = startingDraft(entry.section);
      const untouched = existing.document && !existing.document.editedByUser && existing.document.source === "draft";
      keep.push({
        ...placed(entry),
        sectionId: existing.id,
        refresh: untouched && draft && existing.document ? { documentId: existing.document.id, draft } : null,
      });
    } else {
      add.push({ ...placed(entry), draft: startingDraft(entry.section) });
    }
  }

  const remove = stored
    .filter((section) => !matched.has(section.id))
    .map((section) => ({
      sectionId: section.id,
      code: section.code,
      title: section.title,
      hasContent: Boolean(section.document && (section.document.status !== "empty" || section.document.source !== "draft" || section.document.editedByUser)),
    }));

  return { keep, add, remove };
}

export interface UnkeyedSection {
  readonly id: string;
  readonly parentId: string | null;
  readonly position: number;
  readonly code: string;
}

export class StructureMismatchError extends Error {
  constructor(reason: string) {
    super(`Stored sections don't match the template: ${reason}`);
    this.name = "StructureMismatchError";
  }
}

/**
 * For Dossiers stored before plan keys existed: finds each stored Section's
 * plan key by walking the regenerated plan and the stored tree side by side
 * (same parent, position and code).
 */
export function matchPlanKeys(stored: readonly UnkeyedSection[], plan: readonly ClassifiedSection[]): Map<string, string> {
  const storedChildren = new Map<string | null, UnkeyedSection[]>();
  for (const section of stored) storedChildren.set(section.parentId, [...(storedChildren.get(section.parentId) ?? []), section]);
  const planChildren = new Map<string | null, PlannedSection[]>();
  for (const { section } of plan) planChildren.set(section.parentKey, [...(planChildren.get(section.parentKey) ?? []), section]);

  const keys = new Map<string, string>();
  const walk = (storedParent: string | null, planParent: string | null) => {
    const storedList = [...(storedChildren.get(storedParent) ?? [])].sort((a, b) => a.position - b.position);
    const planList = [...(planChildren.get(planParent) ?? [])].sort((a, b) => a.position - b.position);
    if (storedList.length !== planList.length) throw new StructureMismatchError(`${storedList.length} vs ${planList.length} sections under ${planParent ?? "root"}`);
    storedList.forEach((section, index) => {
      const planned = planList[index];
      if (section.code !== planned.code) throw new StructureMismatchError(`${section.code} vs ${planned.code}`);
      keys.set(section.id, planned.key);
      walk(section.id, planned.key);
    });
  };
  walk(null, null);
  return keys;
}
