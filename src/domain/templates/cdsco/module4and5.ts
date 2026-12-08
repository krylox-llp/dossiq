import { draftSection, pdfSection, sectionGroup } from "../../templateStructure/template";

/**
 * Modules 4 and 5 hold study reports, so their Sections are mostly PDF
 * Sections. For a drug already approved in India, Module 4 shrinks to
 * literature and Module 5 centres on the bioequivalence study.
 */

export const cdscoModule4 = sectionGroup("M4", "Nonclinical study reports", [
  sectionGroup(
    "4.2",
    "Study reports",
    [
      pdfSection("4.2.1", "Pharmacology"),
      pdfSection("4.2.2", "Pharmacokinetics"),
      pdfSection("4.2.3", "Toxicology"),
    ],
    { appliesTo: ["new_drug"] },
  ),
  pdfSection("4.3", "Literature references", { required: false }),
]);

export const cdscoModule5 = sectionGroup("M5", "Clinical study reports", [
  draftSection(
    "5.2",
    "Tabular listing of all clinical studies",
    `[Table: study identifier, objective, design, test product and reference, subjects, duration, status]`,
  ),
  sectionGroup("5.3", "Clinical study reports", [
    sectionGroup("5.3.1", "Reports of biopharmaceutic studies", [
      pdfSection("5.3.1.1", "Bioavailability study reports", { appliesTo: ["new_drug"] }),
      pdfSection("5.3.1.2", "Comparative BA and bioequivalence study reports"),
      pdfSection("5.3.1.3", "In vitro–in vivo correlation study reports", { required: false, appliesTo: ["new_drug"] }),
      pdfSection("5.3.1.4", "Bioanalytical and analytical methods for human studies"),
    ]),
    pdfSection("5.3.3", "Human pharmacokinetic study reports", { appliesTo: ["new_drug"] }),
    pdfSection("5.3.4", "Human pharmacodynamic study reports", { appliesTo: ["new_drug"], required: false }),
    pdfSection("5.3.5", "Efficacy and safety study reports", { appliesTo: ["new_drug"] }),
    pdfSection("5.3.6", "Post-marketing experience", { required: false }),
    pdfSection("5.3.7", "Case report forms and individual patient listings", { appliesTo: ["new_drug"], required: false }),
  ]),
  pdfSection("5.4", "Literature references", { required: false }),
]);
