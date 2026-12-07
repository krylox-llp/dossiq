import { draft, group, pdf } from "../../templateStructure/template";

/** Module 3 — Quality (ICH M4Q). */

const drugSubstance = group(
  "3.2.S",
  "{{drugSubstance.name}} · {{drugSubstance.manufacturer}}",
  [
    group("3.2.S.1", "General information", [
      draft(
        "3.2.S.1.1",
        "Nomenclature",
        `Recommended INN: {{drugSubstance.name}}
Compendial name: [pharmacopoeial name]
Chemical name: [IUPAC name]
CAS registry number: [CAS number]`,
      ),
      draft(
        "3.2.S.1.2",
        "Structure",
        `Structural formula: [structure]
Molecular formula: [formula]
Relative molecular mass: [mass]`,
      ),
      draft(
        "3.2.S.1.3",
        "General properties",
        `{{drugSubstance.name}} is a [appearance]. Solubility: [solubility profile]. pKa: [pKa]. Polymorphism: [polymorphic form].`,
      ),
    ]),
    group("3.2.S.2", "Manufacture", [
      draft(
        "3.2.S.2.1",
        "Manufacturer(s)",
        `Manufacturer: {{drugSubstance.manufacturer}}
Address: [manufacturer address]
Responsibility: [manufacture, testing, release]`,
      ),
      draft(
        "3.2.S.2.2",
        "Description of manufacturing process and process controls",
        `# Flow diagram
[Flow diagram of the synthetic route]

# Narrative description
{{drugSubstance.name}} is manufactured by [description of steps, solvents, reagents and batch size].`,
      ),
      draft("3.2.S.2.3", "Control of materials", `Starting materials: [starting materials and their specifications].`),
      draft("3.2.S.2.4", "Controls of critical steps and intermediates", `Critical steps: [steps, controls, acceptance criteria].`),
      draft("3.2.S.2.5", "Process validation and/or evaluation", `[Process validation summary].`, { required: false }),
      draft("3.2.S.2.6", "Manufacturing process development", `[Development history of the process].`, { required: false }),
    ]),
    group("3.2.S.3", "Characterisation", [
      draft(
        "3.2.S.3.1",
        "Elucidation of structure and other characteristics",
        `The structure of {{drugSubstance.name}} was confirmed by [IR, NMR, MS, elemental analysis].`,
      ),
      draft(
        "3.2.S.3.2",
        "Impurities",
        `# Organic impurities
[Process-related impurities and degradation products]

# Residual solvents
[Solvents and ICH Q3C class]

# Elemental impurities
[ICH Q3D risk assessment summary]

# Nitrosamine impurities
[Risk assessment conclusion]`,
      ),
    ]),
    group("3.2.S.4", "Control of drug substance", [
      draft("3.2.S.4.1", "Specification", `{{drugSubstance.name}} complies with [pharmacopoeia] and the following specification: [tests, methods, acceptance criteria].`),
      draft("3.2.S.4.2", "Analytical procedures", `[Description of non-compendial analytical procedures].`),
      draft("3.2.S.4.3", "Validation of analytical procedures", `[Validation summary per ICH Q2].`),
      draft("3.2.S.4.4", "Batch analyses", `Results for batches [batch numbers] comply with the specification.`),
      draft("3.2.S.4.5", "Justification of specification", `[Justification of tests and limits].`),
    ]),
    draft("3.2.S.5", "Reference standards or materials", `Working standard: [lot], qualified against [primary standard].`),
    draft("3.2.S.6", "Container closure system", `{{drugSubstance.name}} is packed in [inner liner] inside [outer container].`),
    group("3.2.S.7", "Stability", [
      draft(
        "3.2.S.7.1",
        "Stability summary and conclusions",
        `Stability studies on [n] batches at [long-term condition] and [accelerated condition] support a retest period of [period].`,
      ),
      draft("3.2.S.7.2", "Post-approval stability protocol and stability commitment", `[Commitment].`),
      pdf("3.2.S.7.3", "Stability data"),
    ]),
  ],
  { repeat: "per_drug_substance" },
);

const drugProduct = group(
  "3.2.P",
  "{{product.dosageForm}}, {{strength}}",
  [
    draft(
      "3.2.P.1",
      "Description and composition",
      `# Description
{{product.name}} {{strength}} are [colour], [shape] {{product.dosageForm}} debossed with [marking].

# Composition
[Composition table: component, function, quantity per unit, reference to standard]`,
    ),
    draft(
      "3.2.P.2",
      "Pharmaceutical development",
      `# Components of the drug product
[Compatibility of drug substance and excipients]

# Drug product
[Formulation development, overages, physicochemical and biological properties]

# Manufacturing process development
[Process development and critical process parameters]

# Container closure system
[Suitability of the container closure system]

# Dissolution
[Dissolution method development and discriminatory power]`,
    ),
    group("3.2.P.3", "Manufacture", [
      draft("3.2.P.3.1", "Manufacturer(s)", `{{site.name}}, {{site.address}} — manufacture, packaging, testing and release.`),
      draft("3.2.P.3.2", "Batch formula", `Batch size: [batch size]. [Batch formula table: component, quantity per batch].`),
      draft(
        "3.2.P.3.3",
        "Description of manufacturing process and process controls",
        `# Flow diagram
[Flow diagram]

# Narrative description
[Dispensing, granulation, drying, blending, compression, coating, packaging]`,
      ),
      draft("3.2.P.3.4", "Controls of critical steps and intermediates", `[Critical steps, in-process controls and acceptance criteria].`),
      draft("3.2.P.3.5", "Process validation and/or evaluation", `Process validation on [n] consecutive batches of [batch size]: [summary of results].`),
    ]),
    group("3.2.P.4", "Control of excipients", [
      draft("3.2.P.4.1", "Specifications", `All excipients comply with [pharmacopoeia] monographs.`),
      draft("3.2.P.4.2", "Analytical procedures", `Pharmacopoeial methods are used.`, { required: false }),
      draft("3.2.P.4.3", "Validation of analytical procedures", `[Not applicable for compendial methods / validation summary].`, { required: false }),
      draft("3.2.P.4.4", "Justification of specifications", `[Justification].`, { required: false }),
      draft("3.2.P.4.5", "Excipients of human or animal origin", `[Statement on TSE/BSE risk].`, { required: false }),
      draft("3.2.P.4.6", "Novel excipients", `[None / details].`, { required: false }),
    ]),
    group("3.2.P.5", "Control of drug product", [
      draft("3.2.P.5.1", "Specification(s)", `# Release and shelf-life specification
[Tests, methods and acceptance criteria: description, identification, assay, dissolution, related substances, uniformity of dosage units, microbial limits]`),
      draft("3.2.P.5.2", "Analytical procedures", `[Description of analytical procedures].`),
      draft("3.2.P.5.3", "Validation of analytical procedures", `[Validation summary per ICH Q2].`),
      draft("3.2.P.5.4", "Batch analyses", `Results for batches [batch numbers] of batch size [batch size] comply with the specification.`),
      draft("3.2.P.5.5", "Characterisation of impurities", `[Degradation products and their qualification].`),
      draft("3.2.P.5.6", "Justification of specification(s)", `[Justification].`),
    ]),
    draft("3.2.P.6", "Reference standards or materials", `Reference standards used: [source and lot].`),
    draft(
      "3.2.P.7",
      "Container closure system",
      `{{product.name}} {{strength}} is packed in [blister type] blisters of [n] units in a printed carton with a package insert. Primary packaging materials comply with [standard].`,
    ),
    group("3.2.P.8", "Stability", [
      draft(
        "3.2.P.8.1",
        "Stability summary and conclusion",
        `Stability studies on [n] batches at [long-term condition] and [accelerated condition] support a shelf life of [shelf life] with the storage statement "[storage statement]".`,
      ),
      draft("3.2.P.8.2", "Post-approval stability protocol and stability commitment", `The first [n] commercial batches will be placed on long-term stability at [condition].`),
      pdf("3.2.P.8.3", "Stability data"),
    ]),
  ],
  { repeat: "per_strength" },
);

export const cdscoModule3 = group("M3", "Quality", [
  group("3.2", "Body of data", [
    drugSubstance,
    drugProduct,
    group(
      "3.2.A",
      "Appendices",
      [
        draft("3.2.A.1", "Facilities and equipment", `[Facilities and equipment, if applicable].`, { required: false }),
        draft("3.2.A.2", "Adventitious agents safety evaluation", `[Evaluation, if applicable].`, { required: false }),
        draft("3.2.A.3", "Novel excipients", `[Details, if applicable].`, { required: false }),
      ],
      { required: false },
    ),
    group("3.2.R", "Regional information", [
      pdf("3.2.R.1", "Executed batch manufacturing records"),
      pdf("3.2.R.2", "Master formula / master production record"),
      draft("3.2.R.3", "Comparative dissolution profile", `Comparative dissolution of {{product.name}} versus [reference product] in [media]: f2 = [value].`, {
        appliesTo: ["approved_drug"],
      }),
    ]),
  ]),
  pdf("3.3", "Literature references", { required: false }),
]);
