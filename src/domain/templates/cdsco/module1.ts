import { draftSection, pdfSection, sectionGroup } from "../../templateStructure/template";

/**
 * Module 1 — Administrative and regional information for CDSCO (India),
 * following the structure of CDSCO's CTD guidance for applications under the
 * New Drugs and Clinical Trials Rules, 2019. Numbering below 1.x is this
 * app's; it should be checked against the current CDSCO checklist before a
 * real submission. Comprehensive tables of contents are generated at
 * Compilation and are therefore not Sections here.
 */
export const cdscoModule1 = sectionGroup("M1", "Regional — India (CDSCO)", [
  draftSection(
    "1.1",
    "Cover letter",
    `To
The Drugs Controller General (India)
Central Drugs Standard Control Organisation, FDA Bhawan, New Delhi

Subject: Application for grant of permission for {{product.name}} ({{product.dosageForm}}, {{product.strengths}})

Dear Sir/Madam,

{{applicant.name}} hereby submits an application in CTD format for {{product.name}} {{product.dosageForm}}, {{product.strengths}}, containing {{drugSubstances.names}}, manufactured at {{site.name}}, {{site.address}}.

The application is submitted under [application category under NDCT Rules, 2019] and the fee of [amount] has been paid vide [challan reference and date].

Yours faithfully,
[Name of authorised signatory]
[Designation]
{{applicant.name}}`,
    { prefilled: true },
  ),
  draftSection(
    "1.2",
    "Application form",
    `# Application under the New Drugs and Clinical Trials Rules, 2019

Form: [form number applicable to the application]

## Applicant
Name: {{applicant.name}}
Address: {{applicant.address}}

## Product
Name of the drug: {{product.name}}
Dosage form: {{product.dosageForm}}
Strength(s): {{product.strengths}}
Active ingredient(s): {{drugSubstances.names}}

## Manufacturing site
{{site.name}}, {{site.address}}`,
    { prefilled: true },
  ),
  pdfSection("1.3", "Fee receipt (treasury challan / online payment)"),
  sectionGroup("1.4", "Applicant and manufacturer information", [
    draftSection(
      "1.4.1",
      "Applicant information",
      `Name of applicant: {{applicant.name}}
Registered address: {{applicant.address}}
Constitution of the firm: [proprietorship / partnership / company]
Contact person: [name, designation, telephone, e-mail]`,
      { prefilled: true },
    ),
    draftSection(
      "1.4.2",
      "Manufacturing site information",
      `Name of manufacturing site: {{site.name}}
Address: {{site.address}}
Manufacturing licence number: [licence number and validity]
Activities performed at the site: [manufacture, packaging, testing, release]`,
      { prefilled: true },
    ),
  ]),
  pdfSection("1.5", "Power of Attorney / authorisation letter"),
  pdfSection("1.6", "Manufacturing licence"),
  pdfSection("1.7", "GMP certificate (WHO-GMP / Schedule M compliance)"),
  pdfSection("1.8", "Free Sale Certificate / Certificate of Pharmaceutical Product", { required: false }),
  sectionGroup("1.9", "Product information", [
    draftSection(
      "1.9.1",
      "Prescribing information (package insert)",
      `# {{product.name}} {{product.dosageForm}} {{product.strengths}}

## Composition
Each [unit] contains: {{drugSubstances.names}} [quantity] [pharmacopoeial grade].

## Therapeutic indications
[Indications]

## Posology and method of administration
[Dose, frequency, route]

## Contraindications
[Contraindications]

## Warnings and precautions
[Warnings and precautions]

## Storage
[Storage conditions]`,
    ),
    draftSection(
      "1.9.2",
      "Labels and carton text",
      `# Label and carton text

{{product.name}} {{product.dosageForm}} {{product.strengths}}
Manufactured by: {{site.name}}, {{site.address}}
Marketed by: {{applicant.name}}
Batch No.: [batch number] Mfg. date: [date] Exp. date: [date]
Storage: [storage statement]
Schedule: [schedule as applicable]`,
    ),
    draftSection(
      "1.9.3",
      "Patient information leaflet",
      `# Patient information leaflet — {{product.name}}

What {{product.name}} is and what it is used for: [plain-language description]

How to take {{product.name}}: [plain-language dosing]`,
      { required: false },
    ),
  ]),
  draftSection(
    "1.10",
    "Regulatory status in other countries",
    `{{product.name}} is [approved / under review / not filed] in the following countries: [country, approval date, authority].`,
    { appliesTo: ["new_drug"] },
  ),
  draftSection(
    "1.11",
    "Undertakings",
    `{{applicant.name}} undertakes that:

1. The information furnished in this application is true and correct to the best of our knowledge.
2. {{product.name}} will be manufactured at {{site.name}} in compliance with Schedule M of the Drugs Rules, 1945.
3. [Additional undertakings required for the application category]

[Name and signature of authorised signatory]`,
    { prefilled: true },
  ),
]);
