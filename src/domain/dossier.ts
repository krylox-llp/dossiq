/**
 * Dossier setup vocabulary (see GLOSSARY.md: Dossier, Target Authority,
 * Format, Application Type).
 */

export const TARGET_AUTHORITIES = ["CDSCO"] as const;
export type TargetAuthority = (typeof TARGET_AUTHORITIES)[number];

export const TARGET_AUTHORITY_LABELS: Record<TargetAuthority, string> = {
  CDSCO: "India (CDSCO)",
};

export const FORMATS = ["CTD"] as const;
export type Format = (typeof FORMATS)[number];

export const APPLICATION_TYPES = ["new_drug", "approved_drug"] as const;
export type ApplicationType = (typeof APPLICATION_TYPES)[number];

export const APPLICATION_TYPE_LABELS: Record<ApplicationType, string> = {
  new_drug: "New drug",
  approved_drug: "Drug already approved in India",
};

export interface DrugSubstance {
  readonly name: string;
  readonly manufacturer: string;
}

export interface Organisation {
  readonly name: string;
  readonly address: string;
}

export interface Product {
  readonly name: string;
  readonly dosageForm: string;
  readonly strengths: readonly string[];
}

/** Everything the New Dossier form collects. */
export interface NewDossierInputs {
  readonly product: Product;
  readonly drugSubstances: readonly DrugSubstance[];
  readonly applicant: Organisation;
  readonly manufacturingSite: Organisation;
  readonly targetAuthority: TargetAuthority;
  readonly applicationType: ApplicationType;
  readonly format: Format;
}

export class InvalidDossierInputsError extends Error {
  constructor(readonly problems: readonly string[]) {
    super(`Invalid New Dossier inputs: ${problems.join("; ")}`);
    this.name = "InvalidDossierInputsError";
  }
}

/** Throws InvalidDossierInputsError listing every problem found. */
export function assertValidDossierInputs(inputs: NewDossierInputs): void {
  const problems: string[] = [];
  const blank = (value: string) => value.trim().length === 0;

  if (blank(inputs.product.name)) problems.push("product name is required");
  if (blank(inputs.product.dosageForm)) problems.push("dosage form is required");
  if (inputs.product.strengths.length === 0) problems.push("at least one strength is required");
  if (inputs.product.strengths.some(blank)) problems.push("strengths must not be blank");
  if (new Set(inputs.product.strengths).size !== inputs.product.strengths.length) {
    problems.push("strengths must be unique");
  }
  if (inputs.drugSubstances.length === 0) problems.push("at least one drug substance is required");
  inputs.drugSubstances.forEach((substance, index) => {
    if (blank(substance.name)) problems.push(`drug substance #${index + 1} needs a name`);
    if (blank(substance.manufacturer)) problems.push(`drug substance #${index + 1} needs a manufacturer`);
  });
  if (blank(inputs.applicant.name)) problems.push("applicant name is required");
  if (blank(inputs.manufacturingSite.name)) problems.push("manufacturing site name is required");

  if (problems.length > 0) throw new InvalidDossierInputsError(problems);
}
