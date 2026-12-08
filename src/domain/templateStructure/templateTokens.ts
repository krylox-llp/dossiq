import type { DrugSubstance, NewDossierInputs } from "../dossier";

/**
 * `{{token}}` substitution for template titles and boilerplate. Tokens come
 * from the New Dossier inputs plus, inside a repeated group, the item being
 * repeated (a drug substance or a strength).
 */

export type TokenValues = Readonly<Record<string, string>>;

export class UnknownTemplateTokenError extends Error {
  constructor(readonly token: string, readonly text: string) {
    super(`Unknown template token {{${token}}} in "${text.slice(0, 80)}"`);
    this.name = "UnknownTemplateTokenError";
  }
}

const TOKEN_PATTERN = /\{\{\s*([\w.]+)\s*\}\}/g;

function joinList(items: readonly string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

export function tokensFromInputs(inputs: NewDossierInputs): TokenValues {
  return {
    "product.name": inputs.product.name,
    "product.dosageForm": inputs.product.dosageForm,
    "product.strengths": joinList(inputs.product.strengths),
    "drugSubstances.names": joinList(inputs.drugSubstances.map((substance) => substance.name)),
    "applicant.name": inputs.applicant.name,
    "applicant.address": inputs.applicant.address,
    "site.name": inputs.manufacturingSite.name,
    "site.address": inputs.manufacturingSite.address,
    targetAuthority: inputs.targetAuthority,
  };
}

export function tokensForDrugSubstance(substance: DrugSubstance): TokenValues {
  return { "drugSubstance.name": substance.name, "drugSubstance.manufacturer": substance.manufacturer };
}

export function tokensForStrength(strength: string): TokenValues {
  return { strength };
}

export function renderTokens(text: string, values: TokenValues): string {
  return text.replace(TOKEN_PATTERN, (_match, token: string) => {
    const value = values[token];
    if (value === undefined) throw new UnknownTemplateTokenError(token, text);
    return value;
  });
}
