import { assertValidDossierInputs, type NewDossierInputs } from "../dossier";
import { parseBoilerplate } from "../draftContent";
import type { PlannedDocument, PlannedSection, TemplateStructurePlan } from "./plan";
import type { DossierTemplate, GroupTemplate, RepeatRule, TemplateNode } from "./template";
import {
  renderTokens,
  tokensForDrugSubstance,
  tokensForStrength,
  tokensFromInputs,
  type TokenValues,
} from "./templateTokens";

/** One concrete copy of a template node: which token values it renders with. */
interface Instance {
  readonly tokens: TokenValues;
  readonly keySuffix: string;
}

function instancesFor(repeat: RepeatRule | undefined, inputs: NewDossierInputs, tokens: TokenValues): Instance[] {
  switch (repeat) {
    case undefined:
      return [{ tokens, keySuffix: "" }];
    case "per_drug_substance":
      return inputs.drugSubstances.map((substance, index) => ({
        tokens: { ...tokens, ...tokensForDrugSubstance(substance) },
        keySuffix: `#${index}`,
      }));
    case "per_strength":
      return inputs.product.strengths.map((strength, index) => ({
        tokens: { ...tokens, ...tokensForStrength(strength) },
        keySuffix: `#${index}`,
      }));
  }
}

function initialDocuments(node: TemplateNode, title: string, tokens: TokenValues): PlannedDocument[] {
  if (node.kind !== "draft") return [];
  return [
    {
      kind: "draft",
      title,
      content: parseBoilerplate(renderTokens(node.boilerplate, tokens)),
      status: node.prefilled ? "drafted" : "empty",
    },
  ];
}

/**
 * Builds the Template Structure for a new Dossier: filters the template by
 * Application Type, repeats groups per drug substance / strength, renders
 * `{{tokens}}`, and gives every Draft leaf its starting Draft.
 */
export function generateTemplateStructure(template: DossierTemplate, inputs: NewDossierInputs): TemplateStructurePlan {
  assertValidDossierInputs(inputs);
  if (template.targetAuthority !== inputs.targetAuthority) {
    throw new Error(`Template is for ${template.targetAuthority}, inputs target ${inputs.targetAuthority}`);
  }

  const sections: PlannedSection[] = [];

  const visit = (nodes: readonly TemplateNode[], parentKey: string | null, tokens: TokenValues) => {
    let position = 0;
    for (const node of nodes) {
      if (node.appliesTo && !node.appliesTo.includes(inputs.applicationType)) continue;
      const repeat = node.kind === "group" ? node.repeat : undefined;

      for (const instance of instancesFor(repeat, inputs, tokens)) {
        const key = `${parentKey ?? ""}/${node.code}${instance.keySuffix}`;
        const title = renderTokens(node.title, instance.tokens);
        sections.push({
          key,
          parentKey,
          code: node.code,
          title,
          position: position++,
          required: node.required ?? true,
          documents: initialDocuments(node, title, instance.tokens),
        });
        if (node.kind === "group") visit((node as GroupTemplate).children, key, instance.tokens);
      }
    }
  };

  visit(template.modules, null, tokensFromInputs(inputs));
  return { sections };
}
