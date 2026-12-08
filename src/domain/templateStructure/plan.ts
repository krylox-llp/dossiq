import type { DocumentKind } from "../document";
import type { DocumentStatus } from "../documentStatus";
import type { DraftContent } from "../draftContent";
import type { LibraryDocumentVersionId, SectionKey } from "../ids";

/**
 * A concrete Template Structure for one product, before it is stored: the
 * Section tree (parents always precede their children) and the Documents
 * each Section starts with. Keys are stable paths within the plan; storage
 * assigns real ids.
 */

export interface PlannedDraft {
  readonly kind: Extract<DocumentKind, "draft">;
  readonly title: string;
  readonly content: DraftContent;
  readonly status: DocumentStatus;
}

export interface PlannedLibraryLink {
  readonly kind: Extract<DocumentKind, "library_link">;
  readonly title: string;
  readonly libraryDocumentVersionId: LibraryDocumentVersionId;
  readonly status: DocumentStatus;
}

export type PlannedDocument = PlannedDraft | PlannedLibraryLink;

export interface PlannedSection {
  readonly key: SectionKey;
  readonly parentKey: SectionKey | null;
  readonly code: string;
  readonly title: string;
  readonly position: number;
  readonly required: boolean;
  readonly documents: readonly PlannedDocument[];
}

export interface TemplateStructurePlan {
  readonly sections: readonly PlannedSection[];
}

export type SectionLookup = { readonly by: "code"; readonly code: string } | { readonly by: "key"; readonly key: SectionKey };

export class SectionNotFoundError extends Error {
  constructor(
    readonly lookup: SectionLookup,
    /** How many Sections matched: 0 (absent) or more than 1 (ambiguous code). */
    readonly matches: number,
  ) {
    const target = lookup.by === "code" ? `code ${lookup.code}` : `key ${lookup.key}`;
    super(
      matches === 0
        ? `No Section with ${target} in the plan`
        : `Section ${target} is ambiguous (${matches} matches); select by key instead`,
    );
    this.name = "SectionNotFoundError";
  }
}

export class SectionHasNoDraftError extends Error {
  constructor(readonly section: Pick<PlannedSection, "key" | "code">) {
    super(`Section ${section.code} has no Draft to replace`);
    this.name = "SectionHasNoDraftError";
  }
}

/** The single Section with this CTD code. Throws if absent or repeated. */
export function findSectionByCode(plan: TemplateStructurePlan, code: string): PlannedSection {
  const matches = plan.sections.filter((section) => section.code === code);
  if (matches.length !== 1) throw new SectionNotFoundError({ by: "code", code }, matches.length);
  return matches[0];
}

function updateSection(
  plan: TemplateStructurePlan,
  key: SectionKey,
  update: (section: PlannedSection) => PlannedSection,
): TemplateStructurePlan {
  let found = false;
  const sections = plan.sections.map((section) => {
    if (section.key !== key) return section;
    found = true;
    return update(section);
  });
  if (!found) throw new SectionNotFoundError({ by: "key", key }, 0);
  return { sections };
}

/** Returns a new plan with the Document appended to the Section. */
export function addPlannedDocument(
  plan: TemplateStructurePlan,
  sectionKey: SectionKey,
  document: PlannedDocument,
): TemplateStructurePlan {
  return updateSection(plan, sectionKey, (section) => ({ ...section, documents: [...section.documents, document] }));
}

/** Returns a new plan whose Section's first Draft has the given content and status. */
export function replacePlannedDraft(
  plan: TemplateStructurePlan,
  sectionKey: SectionKey,
  content: DraftContent,
  status: DocumentStatus,
): TemplateStructurePlan {
  return updateSection(plan, sectionKey, (section) => {
    const index = section.documents.findIndex((document) => document.kind === "draft");
    if (index < 0) throw new SectionHasNoDraftError(section);
    const documents = section.documents.map((document, i): PlannedDocument =>
      i === index && document.kind === "draft" ? { ...document, content, status } : document,
    );
    return { ...section, documents };
  });
}
