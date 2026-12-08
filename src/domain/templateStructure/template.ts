import type { ApplicationType, TargetAuthority } from "../dossier";

/**
 * A Dossier template: the CTD Section tree for one Target Authority, with the
 * boilerplate each Section's new Draft starts from (GLOSSARY: Template
 * Structure). Templates are data; generateTemplateStructure turns one into a
 * concrete plan for a specific product.
 *
 * Titles and boilerplate may contain `{{token}}` values substituted from the
 * New Dossier inputs (see templateTokens.ts) and `[label]` Placeholders that
 * stay for the Author to fill.
 */

/** How a group Section repeats for the product. */
export type RepeatRule =
  /** One copy per drug substance × manufacturer (e.g. 3.2.S). */
  | "per_drug_substance"
  /** One copy per strength of the dosage form (e.g. 3.2.P). */
  | "per_strength";

export interface SectionTemplateBase {
  readonly code: string;
  readonly title: string;
  /** Required Sections without Documents count as Gaps. Defaults to true. */
  readonly required?: boolean;
  /** Restricts the Section to these Application Types. Defaults to all. */
  readonly appliesTo?: readonly ApplicationType[];
}

/** A Section that holds other Sections. */
export interface SectionGroupTemplate extends SectionTemplateBase {
  readonly kind: "group";
  readonly repeat?: RepeatRule;
  readonly children: readonly SectionTemplate[];
}

/** A leaf Section whose content is written in the app, starting from boilerplate. */
export interface DraftSectionTemplate extends SectionTemplateBase {
  readonly kind: "draft";
  readonly boilerplate: string;
  /**
   * True when the boilerplate is filled from the New Dossier inputs (Module 1
   * forms), so the Draft starts as Drafted rather than Empty.
   */
  readonly prefilled?: boolean;
}

/** A leaf Section whose content is an uploaded or Library-linked PDF. */
export interface PdfSectionTemplate extends SectionTemplateBase {
  readonly kind: "pdf";
}

export type SectionTemplate = SectionGroupTemplate | DraftSectionTemplate | PdfSectionTemplate;

export interface DossierTemplate {
  readonly targetAuthority: TargetAuthority;
  readonly modules: readonly SectionGroupTemplate[];
}

/* Builders keep the template data files compact and readable. */

export type SectionTemplateOptions = Pick<SectionTemplateBase, "required" | "appliesTo">;

export function sectionGroup(
  code: string,
  title: string,
  children: readonly SectionTemplate[],
  options: SectionTemplateOptions & { repeat?: RepeatRule } = {},
): SectionGroupTemplate {
  return { kind: "group", code, title, children, ...options };
}

export function draftSection(
  code: string,
  title: string,
  boilerplate: string,
  options: SectionTemplateOptions & { prefilled?: boolean } = {},
): DraftSectionTemplate {
  return { kind: "draft", code, title, boilerplate, ...options };
}

export function pdfSection(code: string, title: string, options: SectionTemplateOptions = {}): PdfSectionTemplate {
  return { kind: "pdf", code, title, ...options };
}
