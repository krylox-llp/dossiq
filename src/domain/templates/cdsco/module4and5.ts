import { draft, group, pdf } from "../../templateStructure/template";

/**
 * Modules 4 and 5 hold study reports, so their Sections are mostly PDF
 * Sections. For a drug already approved in India, Module 4 shrinks to
 * literature and Module 5 centres on the bioequivalence study.
 */

export const cdscoModule4 = group("M4", "Nonclinical study reports", [
  group(
    "4.2",
    "Study reports",
    [
      pdf("4.2.1", "Pharmacology"),
      pdf("4.2.2", "Pharmacokinetics"),
      pdf("4.2.3", "Toxicology"),
    ],
    { appliesTo: ["new_drug"] },
  ),
  pdf("4.3", "Literature references", { required: false }),
]);

export const cdscoModule5 = group("M5", "Clinical study reports", [
  draft(
    "5.2",
    "Tabular listing of all clinical studies",
    `[Table: study identifier, objective, design, test product and reference, subjects, duration, status]`,
  ),
  group("5.3", "Clinical study reports", [
    group("5.3.1", "Reports of biopharmaceutic studies", [
      pdf("5.3.1.1", "Bioavailability study reports", { appliesTo: ["new_drug"] }),
      pdf("5.3.1.2", "Comparative BA and bioequivalence study reports"),
      pdf("5.3.1.3", "In vitro–in vivo correlation study reports", { required: false, appliesTo: ["new_drug"] }),
      pdf("5.3.1.4", "Bioanalytical and analytical methods for human studies"),
    ]),
    pdf("5.3.3", "Human pharmacokinetic study reports", { appliesTo: ["new_drug"] }),
    pdf("5.3.4", "Human pharmacodynamic study reports", { appliesTo: ["new_drug"], required: false }),
    pdf("5.3.5", "Efficacy and safety study reports", { appliesTo: ["new_drug"] }),
    pdf("5.3.6", "Post-marketing experience", { required: false }),
    pdf("5.3.7", "Case report forms and individual patient listings", { appliesTo: ["new_drug"], required: false }),
  ]),
  pdf("5.4", "Literature references", { required: false }),
]);
