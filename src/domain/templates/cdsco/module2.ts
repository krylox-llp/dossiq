import { draft, group } from "../../templateStructure/template";

/** Module 2 — CTD summaries (ICH M4, M4Q, M4S, M4E). */
export const cdscoModule2 = group("M2", "Summaries", [
  draft(
    "2.2",
    "Introduction",
    `{{product.name}} {{product.dosageForm}} ({{product.strengths}}) contains {{drugSubstances.names}}. It is proposed for [indication] in [patient population].

The product is manufactured by {{site.name}} and submitted by {{applicant.name}}.`,
  ),
  group("2.3", "Quality overall summary", [
    draft(
      "2.3.I",
      "Introduction",
      `{{product.name}} {{product.dosageForm}}, {{product.strengths}}. Proprietary name: [proprietary name]. Route of administration: [route].`,
    ),
    group(
      "2.3.S",
      "{{drugSubstance.name}} · {{drugSubstance.manufacturer}}",
      [
        draft(
          "2.3.S.1",
          "General information",
          `{{drugSubstance.name}} is [description]. Molecular formula: [formula]; relative molecular mass: [mass]. See 3.2.S.1.`,
        ),
        draft(
          "2.3.S.2",
          "Manufacture",
          `{{drugSubstance.name}} is manufactured by {{drugSubstance.manufacturer}} by [brief description of the route]. Critical steps and controls are summarised in 3.2.S.2.`,
        ),
        draft(
          "2.3.S.3",
          "Characterisation",
          `The structure of {{drugSubstance.name}} has been confirmed by [techniques]. Potential impurities are [impurity summary].`,
        ),
        draft(
          "2.3.S.4",
          "Control of drug substance",
          `{{drugSubstance.name}} is controlled to [pharmacopoeia / in-house] specification including [key tests]. Batch analyses of [n] batches comply.`,
        ),
        draft("2.3.S.5", "Reference standards or materials", `Reference standard: [source and lot].`),
        draft("2.3.S.6", "Container closure system", `{{drugSubstance.name}} is packed in [primary packaging].`),
        draft(
          "2.3.S.7",
          "Stability",
          `Stability data on [n] batches support a retest period of [period] when stored at [condition].`,
        ),
      ],
      { repeat: "per_drug_substance" },
    ),
    group(
      "2.3.P",
      "{{product.dosageForm}}, {{strength}}",
      [
        draft(
          "2.3.P.1",
          "Description and composition",
          `{{product.name}} {{strength}} is a [description of the dosage form]. Composition: [summary of components and quantities].`,
        ),
        draft(
          "2.3.P.2",
          "Pharmaceutical development",
          `The formulation was developed to [development rationale]. Critical quality attributes: [CQAs].`,
        ),
        draft(
          "2.3.P.3",
          "Manufacture",
          `{{product.name}} {{strength}} is manufactured at {{site.name}} by [process summary] at a batch size of [batch size].`,
        ),
        draft("2.3.P.4", "Control of excipients", `All excipients comply with [pharmacopoeia].`),
        draft(
          "2.3.P.5",
          "Control of drug product",
          `The drug product specification includes [key tests]. Batch analyses of [n] batches comply.`,
        ),
        draft("2.3.P.6", "Reference standards or materials", `Reference standards: [source and lot].`),
        draft("2.3.P.7", "Container closure system", `The product is packed in [primary pack].`),
        draft(
          "2.3.P.8",
          "Stability",
          `Stability data support a shelf life of [shelf life] when stored [storage condition].`,
        ),
      ],
      { repeat: "per_strength" },
    ),
    draft("2.3.A", "Appendices", `[Facilities, adventitious agents and novel excipients summary, if applicable.]`, {
      required: false,
    }),
    draft("2.3.R", "Regional information", `[Summary of India-specific quality information, if any.]`, {
      required: false,
    }),
  ]),
  draft(
    "2.4",
    "Nonclinical overview",
    `# Overview of the nonclinical testing strategy
[Strategy]

# Pharmacology
[Summary]

# Pharmacokinetics
[Summary]

# Toxicology
[Summary]

# Integrated overview and conclusions
[Conclusions]`,
    { appliesTo: ["new_drug"] },
  ),
  draft(
    "2.4",
    "Nonclinical overview",
    `The pharmacology and toxicology of {{drugSubstances.names}} are well established. This overview is based on published literature: [key references].`,
    { appliesTo: ["approved_drug"] },
  ),
  draft(
    "2.5",
    "Clinical overview",
    `# Product development rationale
[Rationale]

# Overview of biopharmaceutics
[Summary]

# Overview of clinical pharmacology
[Summary]

# Overview of efficacy
[Summary]

# Overview of safety
[Summary]

# Benefits and risks conclusions
[Conclusions]`,
    { appliesTo: ["new_drug"] },
  ),
  draft(
    "2.5",
    "Clinical overview",
    `{{product.name}} {{product.strengths}} has been shown to be bioequivalent to the reference product [reference product, manufacturer] in [study design]. 90% confidence intervals for Cmax and AUC were within [limits].`,
    { appliesTo: ["approved_drug"] },
  ),
  group(
    "2.6",
    "Nonclinical written and tabulated summaries",
    [
      draft("2.6.1", "Introduction", `[Introduction]`),
      draft("2.6.2", "Pharmacology written summary", `[Primary and secondary pharmacodynamics, safety pharmacology]`),
      draft("2.6.3", "Pharmacology tabulated summary", `[Tabulated summary]`),
      draft("2.6.4", "Pharmacokinetics written summary", `[Absorption, distribution, metabolism, excretion]`),
      draft("2.6.5", "Pharmacokinetics tabulated summary", `[Tabulated summary]`),
      draft("2.6.6", "Toxicology written summary", `[Single-dose, repeat-dose, genotoxicity, carcinogenicity, reproductive toxicity]`),
      draft("2.6.7", "Toxicology tabulated summary", `[Tabulated summary]`),
    ],
    { appliesTo: ["new_drug"] },
  ),
  group("2.7", "Clinical summary", [
    draft(
      "2.7.1",
      "Summary of biopharmaceutic studies and associated analytical methods",
      `Study [study number]: [design], [subjects], [reference product]. Bioanalytical method: [method and validation summary].`,
    ),
    draft("2.7.2", "Summary of clinical pharmacology studies", `[Summary]`, { appliesTo: ["new_drug"] }),
    draft("2.7.3", "Summary of clinical efficacy", `[Summary]`, { appliesTo: ["new_drug"] }),
    draft("2.7.4", "Summary of clinical safety", `[Summary]`, { appliesTo: ["new_drug"] }),
    draft("2.7.5", "Literature references", `[References]`, { appliesTo: ["new_drug"], required: false }),
    draft("2.7.6", "Synopses of individual studies", `[Synopses]`, { appliesTo: ["new_drug"] }),
  ]),
]);
