import type { NewDossierInputs, TargetAuthority } from "@/domain/dossier";
import { defaultRepeatKeys, generateTemplateStructure, type RepeatKeys } from "@/domain/templateStructure/generateTemplateStructure";
import type { DossierTemplate } from "@/domain/templateStructure/template";
import { matchPlanKeys, reconcileStructure, type RemovedSection, type StoredSection } from "@/domain/workspace/reconcile";
import { classifyPlan } from "@/domain/workspace/workspace";
import { dossierStorageFolder } from "@/domain/documents/pdf";
import { NotFoundError } from "./dossiers";
import type { DossierRepository, PdfStorage, TrashedDossier } from "./ports";

/** Editing a Dossier's details (including its structure), and the Trash. */

export interface DossierForEdit {
  readonly inputs: NewDossierInputs;
  readonly repeatKeys: RepeatKeys;
}

/** Repeated items as the form sends them: an existing item keeps its key; a new one has none yet. */
export interface EditAnswers {
  readonly inputs: NewDossierInputs;
  readonly drugSubstanceKeys: readonly (string | null)[];
  readonly strengthKeys: readonly (string | null)[];
}

export interface EditImpact {
  readonly added: number;
  readonly removed: readonly RemovedSection[];
  /** Generated documents nobody has edited yet, updated with the new details. */
  readonly refreshed: number;
}

export class EditNeedsConfirmationError extends Error {
  constructor(readonly removed: readonly RemovedSection[]) {
    super(`Saving would delete ${removed.filter((section) => section.hasContent).length} sections that contain work`);
    this.name = "EditNeedsConfirmationError";
  }
}

export class ConfirmationMismatchError extends Error {
  constructor() {
    super("Type the product name exactly to confirm.");
    this.name = "ConfirmationMismatchError";
  }
}

export class DossierAdmin {
  constructor(
    private readonly templateFor: (authority: TargetAuthority) => DossierTemplate,
    private readonly dossiers: DossierRepository,
    private readonly storage: PdfStorage | null,
    private readonly newKey: () => string = () => crypto.randomUUID().slice(0, 8),
  ) {}

  async forEdit(organisationId: string, dossierId: string): Promise<DossierForEdit> {
    const details = await this.dossiers.details(organisationId, dossierId);
    if (!details) throw new NotFoundError("Dossier");
    return { inputs: details.inputs, repeatKeys: details.repeatKeys ?? defaultRepeatKeys(details.inputs) };
  }

  async previewEdit(organisationId: string, dossierId: string, answers: EditAnswers): Promise<EditImpact> {
    const { change } = await this.plan(organisationId, dossierId, answers);
    return {
      added: change.add.length,
      removed: change.remove,
      refreshed: change.keep.filter((section) => section.refresh).length,
    };
  }

  /** Saves the new details. If Sections holding work would be removed, `confirmedLosingWork` must be true. */
  async applyEdit(organisationId: string, dossierId: string, answers: EditAnswers, confirmedLosingWork: boolean): Promise<void> {
    const { inputs, repeatKeys, change } = await this.plan(organisationId, dossierId, answers);
    if (!confirmedLosingWork && change.remove.some((section) => section.hasContent)) throw new EditNeedsConfirmationError(change.remove);
    await this.dossiers.applyEdit(organisationId, dossierId, { inputs, repeatKeys, change });
  }

  trash(organisationId: string, dossierId: string): Promise<boolean> {
    return this.dossiers.trash(organisationId, dossierId);
  }

  restore(organisationId: string, dossierId: string): Promise<boolean> {
    return this.dossiers.restore(organisationId, dossierId);
  }

  trashed(organisationId: string): Promise<TrashedDossier[]> {
    return this.dossiers.trashed(organisationId);
  }

  /** Permanently deletes a Dossier from the Trash, with its documents and PDFs. The product name must be typed to confirm. */
  async deletePermanently(organisationId: string, dossierId: string, typedName: string): Promise<void> {
    const trashed = (await this.dossiers.trashed(organisationId)).find((dossier) => dossier.id === dossierId);
    if (!trashed) throw new NotFoundError("Dossier in the Trash");
    if (typedName.trim() !== trashed.productName.trim()) throw new ConfirmationMismatchError();
    if (!(await this.dossiers.deletePermanently(organisationId, dossierId))) throw new NotFoundError("Dossier in the Trash");
    await this.storage?.removeFolder(dossierStorageFolder(dossierId));
  }

  private async plan(organisationId: string, dossierId: string, answers: EditAnswers) {
    const details = await this.dossiers.details(organisationId, dossierId);
    if (!details) throw new NotFoundError("Dossier");

    const stored = await this.keyedSections(organisationId, dossierId, details);
    const repeatKeys: RepeatKeys = {
      drugSubstances: answers.drugSubstanceKeys.map((key) => key ?? this.newKey()),
      strengths: answers.strengthKeys.map((key) => key ?? this.newKey()),
    };
    const inputs = { ...answers.inputs, targetAuthority: details.inputs.targetAuthority, format: details.inputs.format };
    const next = classifyPlan(generateTemplateStructure(this.templateFor(inputs.targetAuthority), inputs, repeatKeys));
    return { inputs, repeatKeys, change: reconcileStructure(stored, next) };
  }

  /** Stored Sections with plan keys, finding (and saving) them for Dossiers created before keys were stored. */
  private async keyedSections(organisationId: string, dossierId: string, details: NonNullable<Awaited<ReturnType<DossierRepository["details"]>>>): Promise<StoredSection[]> {
    let keys = new Map(details.sections.flatMap((section) => (section.planKey ? [[section.id, section.planKey] as const] : [])));
    if (keys.size < details.sections.length) {
      const original = classifyPlan(
        generateTemplateStructure(this.templateFor(details.inputs.targetAuthority), details.inputs, details.repeatKeys ?? defaultRepeatKeys(details.inputs)),
      );
      keys = matchPlanKeys(details.sections, original);
      await this.dossiers.setPlanKeys(organisationId, dossierId, keys);
    }
    return details.sections.map((section) => ({ ...section, planKey: keys.get(section.id)! }));
  }
}
