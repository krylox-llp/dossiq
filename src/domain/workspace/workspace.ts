import type { DocumentSource } from "../documents/pdf";
import type { DocumentStatus } from "../documentStatus";
import type { ApplicationType, Format, TargetAuthority } from "../dossier";
import type { CtdModule } from "../dashboard/model";
import type { PlannedSection, TemplateStructurePlan } from "../templateStructure/plan";

/**
 * The editor workspace's view of one Dossier: its Section tree (folders and
 * Documents) and progress. Pure functions over stored rows.
 */

/** group = folder; draft = written in the editor; pdf = supplied as a PDF (upload not built yet). */
export const SECTION_KINDS = ["group", "draft", "pdf"] as const;
export type SectionKind = (typeof SECTION_KINDS)[number];

export interface WorkspaceSection {
  readonly id: string;
  readonly parentId: string | null;
  readonly code: string;
  readonly title: string;
  readonly position: number;
  readonly required: boolean;
  readonly kind: SectionKind;
  readonly module: CtdModule;
  /** The Section's Document, once it has one (draft Sections always do; PDF Sections once a PDF is added). */
  readonly document: { readonly id: string; readonly status: DocumentStatus; readonly source: DocumentSource } | null;
}

export interface WorkspaceDossier {
  readonly id: string;
  readonly productName: string;
  readonly targetAuthority: TargetAuthority;
  readonly applicationType: ApplicationType;
  readonly format: Format;
}

export interface Workspace {
  readonly dossier: WorkspaceDossier;
  readonly sections: readonly WorkspaceSection[];
}

export interface SectionNode extends WorkspaceSection {
  readonly children: readonly SectionNode[];
}

/** Nests Sections under their parents, siblings ordered by position. */
export function buildSectionTree(sections: readonly WorkspaceSection[]): SectionNode[] {
  const byParent = new Map<string | null, WorkspaceSection[]>();
  for (const section of sections) {
    const siblings = byParent.get(section.parentId) ?? [];
    siblings.push(section);
    byParent.set(section.parentId, siblings);
  }
  const build = (parentId: string | null): SectionNode[] =>
    (byParent.get(parentId) ?? [])
      .sort((a, b) => a.position - b.position)
      .map((section) => ({ ...section, children: build(section.id) }));
  return build(null);
}

/** The Section and its ancestors, outermost first (for breadcrumbs and auto-expanding the tree). */
export function sectionPath(sections: readonly WorkspaceSection[], sectionId: string): WorkspaceSection[] {
  const byId = new Map(sections.map((section) => [section.id, section]));
  const path: WorkspaceSection[] = [];
  const seen = new Set<string>();
  let current = byId.get(sectionId);
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    path.unshift(current);
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }
  return path;
}

export interface DraftingProgress {
  readonly drafted: number;
  readonly total: number;
}

/** Sections whose Document has been started (written, uploaded or linked) out of all non-folder Sections. */
export function draftingProgress(sections: readonly WorkspaceSection[]): DraftingProgress {
  const leaves = sections.filter((section) => section.kind !== "group");
  return { drafted: leaves.filter((section) => section.document && section.document.status !== "empty").length, total: leaves.length };
}

/** The first Draft Section in tree order, to open when a Dossier is first shown. */
export function firstDraftSection(sections: readonly WorkspaceSection[]): WorkspaceSection | null {
  const visit = (nodes: readonly SectionNode[]): WorkspaceSection | null => {
    for (const node of nodes) {
      if (node.kind === "draft" && node.document) return node;
      const found = visit(node.children);
      if (found) return found;
    }
    return null;
  };
  return visit(buildSectionTree(sections));
}

export class UnknownModuleError extends Error {
  constructor(readonly code: string) {
    super(`Top-level Section ${code} is not a CTD module (expected M1–M5)`);
    this.name = "UnknownModuleError";
  }
}

/** CTD module of a top-level template Section, from its `M1`…`M5` code. */
export function moduleOfTopLevelCode(code: string): CtdModule {
  const match = /^M([1-5])$/.exec(code);
  if (!match) throw new UnknownModuleError(code);
  return Number(match[1]) as CtdModule;
}

export interface ClassifiedSection {
  readonly section: PlannedSection;
  readonly kind: SectionKind;
  readonly module: CtdModule;
}

/** Labels every planned Section with its kind and CTD module, ready to store. */
export function classifyPlan(plan: TemplateStructurePlan): ClassifiedSection[] {
  const parents = new Set(plan.sections.flatMap((section) => (section.parentKey ? [section.parentKey] : [])));
  const moduleByKey = new Map<string, CtdModule>();
  return plan.sections.map((section) => {
    const ctdModule = section.parentKey ? moduleByKey.get(section.parentKey) : moduleOfTopLevelCode(section.code);
    if (ctdModule === undefined) throw new Error(`Section ${section.key} appears before its parent`);
    moduleByKey.set(section.key, ctdModule);
    const kind: SectionKind = parents.has(section.key)
      ? "group"
      : section.documents.some((document) => document.kind === "draft")
        ? "draft"
        : "pdf";
    return { section, kind, module: ctdModule };
  });
}
