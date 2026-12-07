import type { NewDossierInputs } from "@/domain/dossier";
import type { DossierId, SandboxId } from "@/domain/ids";
import { generateTemplateStructure } from "@/domain/templateStructure/generateTemplateStructure";
import type { TemplateStructurePlan } from "@/domain/templateStructure/plan";
import type { DossierRepository, TemplateLookup } from "./ports";

/** The Template Structure a New Dossier with these inputs starts from. */
export function planNewDossier(templateFor: TemplateLookup, inputs: NewDossierInputs): TemplateStructurePlan {
  return generateTemplateStructure(templateFor(inputs.targetAuthority), inputs);
}

/** New Dossier: builds its Template Structure from the inputs and stores it. */
export class CreateDossier {
  constructor(
    private readonly templateFor: TemplateLookup,
    private readonly dossiers: DossierRepository,
  ) {}

  async execute(sandboxId: SandboxId, inputs: NewDossierInputs): Promise<{ dossierId: DossierId }> {
    return this.dossiers.create(sandboxId, inputs, planNewDossier(this.templateFor, inputs));
  }
}
