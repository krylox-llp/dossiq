import type { NewDossierInputs } from "@/domain/dossier";
import { generateTemplateStructure } from "@/domain/templateStructure/generateTemplateStructure";
import type { DossierTemplate } from "@/domain/templateStructure/template";
import type { TargetAuthority } from "@/domain/dossier";
import type { DossierRepository } from "./ports";

export type TemplateLookup = (targetAuthority: TargetAuthority) => DossierTemplate;

/** New Dossier: builds its Template Structure from the inputs and stores it. */
export class CreateDossier {
  constructor(
    private readonly templateFor: TemplateLookup,
    private readonly dossiers: DossierRepository,
  ) {}

  async execute(sandboxId: string, inputs: NewDossierInputs): Promise<{ dossierId: string }> {
    const plan = generateTemplateStructure(this.templateFor(inputs.targetAuthority), inputs);
    return this.dossiers.create(sandboxId, inputs, plan);
  }
}
