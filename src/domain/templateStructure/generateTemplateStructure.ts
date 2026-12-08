import { assertValidDossierInputs, type NewDossierInputs, type TargetAuthority } from "../dossier";
import { parseBoilerplate } from "../draftContent";
import { asSectionKey, type SectionKey } from "../ids";
import type { PlannedDocument, PlannedSection, TemplateStructurePlan } from "./plan";
import type { DossierTemplate, RepeatRule, SectionTemplate } from "./template";
import {
  renderTokens,
  tokensForDrugSubstance,
  tokensForStrength,
  tokensFromInputs,
  type TokenValues,
} from "./templateTokens";

export class TemplateAuthorityMismatchError extends Error {
  constructor(
    readonly templateAuthority: TargetAuthority,
    readonly inputsAuthority: TargetAuthority,
  ) {
    super(`Template is for ${templateAuthority}, but the inputs target ${inputsAuthority}`);
    this.name = "TemplateAuthorityMismatchError";
  }
}

/** One concrete copy of a Section template: which token values it renders with. */
interface Instance {
  readonly tokens: TokenValues;
  readonly keySuffix: string;
}

/**
 * Stable identities for repeated items, so a Section keeps its key when other
 * substances or strengths are added, removed or renamed. Defaults to the
 * item's position (how Dossiers created before keys existed were laid out).
 */
export interface RepeatKeys {
  readonly drugSubstances: readonly string[];
  readonly strengths: readonly string[];
}

export function defaultRepeatKeys(inputs: NewDossierInputs): RepeatKeys {
  return {
    drugSubstances: inputs.drugSubstances.map((_, index) => String(index)),
    strengths: inputs.product.strengths.map((_, index) => String(index)),
  };
}

export class InvalidRepeatKeysError extends Error {
  constructor(reason: string) {
    super(`Invalid repeat keys: ${reason}`);
    this.name = "InvalidRepeatKeysError";
  }
}

function assertRepeatKeys(keys: RepeatKeys, inputs: NewDossierInputs): void {
  const check = (list: readonly string[], count: number, what: string) => {
    if (list.length !== count) throw new InvalidRepeatKeysError(`${what}: ${list.length} keys for ${count} items`);
    if (new Set(list).size !== list.length) throw new InvalidRepeatKeysError(`${what}: keys must be unique`);
    if (list.some((key) => !/^[\w-]{1,64}$/.test(key))) throw new InvalidRepeatKeysError(`${what}: keys must be short word characters`);
  };
  check(keys.drugSubstances, inputs.drugSubstances.length, "drug substances");
  check(keys.strengths, inputs.product.strengths.length, "strengths");
}

function instancesFor(repeat: RepeatRule | undefined, inputs: NewDossierInputs, tokens: TokenValues, keys: RepeatKeys): Instance[] {
  switch (repeat) {
    case undefined:
      return [{ tokens, keySuffix: "" }];
    case "per_drug_substance":
      return inputs.drugSubstances.map((substance, index) => ({
        tokens: { ...tokens, ...tokensForDrugSubstance(substance) },
        keySuffix: `#${keys.drugSubstances[index]}`,
      }));
    case "per_strength":
      return inputs.product.strengths.map((strength, index) => ({
        tokens: { ...tokens, ...tokensForStrength(strength) },
        keySuffix: `#${keys.strengths[index]}`,
      }));
  }
}

function initialDocuments(template: SectionTemplate, title: string, tokens: TokenValues): PlannedDocument[] {
  if (template.kind !== "draft") return [];
  return [
    {
      kind: "draft",
      title,
      content: parseBoilerplate(renderTokens(template.boilerplate, tokens)),
      status: template.prefilled ? "drafted" : "empty",
    },
  ];
}

/**
 * Builds the Template Structure for a new Dossier: filters the template by
 * Application Type, repeats groups per drug substance / strength, renders
 * `{{tokens}}`, and gives every Draft Section its starting Draft.
 */
export function generateTemplateStructure(
  template: DossierTemplate,
  inputs: NewDossierInputs,
  keys: RepeatKeys = defaultRepeatKeys(inputs),
): TemplateStructurePlan {
  assertValidDossierInputs(inputs);
  assertRepeatKeys(keys, inputs);
  if (template.targetAuthority !== inputs.targetAuthority) {
    throw new TemplateAuthorityMismatchError(template.targetAuthority, inputs.targetAuthority);
  }

  const sections: PlannedSection[] = [];

  const visit = (templates: readonly SectionTemplate[], parentKey: SectionKey | null, tokens: TokenValues) => {
    let position = 0;
    for (const template of templates) {
      if (template.appliesTo && !template.appliesTo.includes(inputs.applicationType)) continue;
      const repeat = template.kind === "group" ? template.repeat : undefined;

      for (const instance of instancesFor(repeat, inputs, tokens, keys)) {
        const key = asSectionKey(`${parentKey ?? ""}/${template.code}${instance.keySuffix}`);
        const title = renderTokens(template.title, instance.tokens);
        sections.push({
          key,
          parentKey,
          code: template.code,
          title,
          position: position++,
          required: template.required ?? true,
          documents: initialDocuments(template, title, instance.tokens),
        });
        if (template.kind === "group") visit(template.children, key, instance.tokens);
      }
    }
  };

  visit(template.modules, null, tokensFromInputs(inputs));
  return { sections };
}
