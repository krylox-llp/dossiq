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

interface TemplateNodeBase {
  readonly code: string;
  readonly title: string;
  /** Required Sections without Documents count as Gaps. Defaults to true. */
  readonly required?: boolean;
  /** Restricts the Section to these Application Types. Defaults to all. */
  readonly appliesTo?: readonly ApplicationType[];
}

export interface GroupTemplate extends TemplateNodeBase {
  readonly kind: "group";
  readonly repeat?: RepeatRule;
  readonly children: readonly TemplateNode[];
}

/** A leaf Section whose content is written in the app, starting from boilerplate. */
export interface DraftLeafTemplate extends TemplateNodeBase {
  readonly kind: "draft";
  readonly boilerplate: string;
  /**
   * True when the boilerplate is filled from the New Dossier inputs (Module 1
   * forms), so the Draft starts as Drafted rather than Empty.
   */
  readonly prefilled?: boolean;
}

/** A leaf Section whose content is an uploaded or Library-linked PDF. */
export interface PdfLeafTemplate extends TemplateNodeBase {
  readonly kind: "pdf";
}

export type TemplateNode = GroupTemplate | DraftLeafTemplate | PdfLeafTemplate;

export interface DossierTemplate {
  readonly targetAuthority: TargetAuthority;
  readonly modules: readonly GroupTemplate[];
}

/* Builders keep the template data files compact and readable. */

type NodeOptions = Pick<TemplateNodeBase, "required" | "appliesTo">;

export function group(
  code: string,
  title: string,
  children: readonly TemplateNode[],
  options: NodeOptions & { repeat?: RepeatRule } = {},
): GroupTemplate {
  return { kind: "group", code, title, children, ...options };
}

export function draft(
  code: string,
  title: string,
  boilerplate: string,
  options: NodeOptions & { prefilled?: boolean } = {},
): DraftLeafTemplate {
  return { kind: "draft", code, title, boilerplate, ...options };
}

export function pdf(code: string, title: string, options: NodeOptions = {}): PdfLeafTemplate {
  return { kind: "pdf", code, title, ...options };
}
