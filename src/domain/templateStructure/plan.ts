import type { DocumentStatus } from "../documentStatus";
import type { DraftContent } from "../draftContent";

/**
 * A concrete Template Structure for one product, before it is stored: the
 * Section tree (parents always precede their children) and the Documents
 * each Section starts with. Keys are stable paths within the plan; storage
 * assigns real ids.
 */

export interface PlannedDraft {
  readonly kind: "draft";
  readonly title: string;
  readonly content: DraftContent;
  readonly status: DocumentStatus;
}

export interface PlannedLibraryLink {
  readonly kind: "library_link";
  readonly title: string;
  readonly libraryDocumentVersionId: string;
  readonly status: DocumentStatus;
}

export type PlannedDocument = PlannedDraft | PlannedLibraryLink;

export interface PlannedSection {
  readonly key: string;
  readonly parentKey: string | null;
  readonly code: string;
  readonly title: string;
  readonly position: number;
  readonly required: boolean;
  readonly documents: readonly PlannedDocument[];
}

export interface TemplateStructurePlan {
  readonly sections: readonly PlannedSection[];
}

export class SectionNotFoundError extends Error {
  constructor(readonly code: string, matches: number) {
    super(
      matches === 0
        ? `No Section with code ${code} in the plan`
        : `Section code ${code} is ambiguous (${matches} matches); select by key instead`,
    );
    this.name = "SectionNotFoundError";
  }
}

/** The single Section with this CTD code. Throws if absent or repeated. */
export function findSectionByCode(plan: TemplateStructurePlan, code: string): PlannedSection {
  const matches = plan.sections.filter((section) => section.code === code);
  if (matches.length !== 1) throw new SectionNotFoundError(code, matches.length);
  return matches[0];
}

function updateSection(
  plan: TemplateStructurePlan,
  key: string,
  update: (section: PlannedSection) => PlannedSection,
): TemplateStructurePlan {
  let found = false;
  const sections = plan.sections.map((section) => {
    if (section.key !== key) return section;
    found = true;
    return update(section);
  });
  if (!found) throw new SectionNotFoundError(key, 0);
  return { sections };
}

/** Returns a new plan with the Document appended to the Section. */
export function addPlannedDocument(
  plan: TemplateStructurePlan,
  sectionKey: string,
  document: PlannedDocument,
): TemplateStructurePlan {
  return updateSection(plan, sectionKey, (section) => ({ ...section, documents: [...section.documents, document] }));
}

/** Returns a new plan whose Section's first Draft has the given content and status. */
export function replacePlannedDraft(
  plan: TemplateStructurePlan,
  sectionKey: string,
  content: DraftContent,
  status: DocumentStatus,
): TemplateStructurePlan {
  return updateSection(plan, sectionKey, (section) => {
    const index = section.documents.findIndex((document) => document.kind === "draft");
    if (index < 0) throw new SectionNotFoundError(`${section.code} (draft)`, 0);
    const documents = section.documents.map((document, i) =>
      i === index ? { ...(document as PlannedDraft), content, status } : document,
    );
    return { ...section, documents };
  });
}
