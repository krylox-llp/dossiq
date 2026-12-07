import type { NewDossierInputs } from "@/domain/dossier";
import type { DemoCertificate } from "./ports";

/**
 * Seed content for every demo sandbox. All companies, people and numbers are
 * fictional; the PDFs are watermarked as such.
 */

export const DEMO_COMPANY = "Aurelin Pharma Pvt. Ltd. (fictional)";
const DEMO_APPLICANT_ADDRESS = "Plot 14, Fictional Industrial Estate, Pune 411000, India";
const DEMO_SITE = "Aurelin Pharma — Unit II (fictional)";
const DEMO_SITE_ADDRESS = "Survey No. 22, Fictional Pharma Park, Ahmedabad 382000, India";
const DEMO_API_MAKER = "Veridane Chemicals Ltd. (fictional)";

export const DEMO_DOSSIER_INPUTS: NewDossierInputs = {
  product: { name: "Paracetamol 500 mg tablets", dosageForm: "film-coated tablets", strengths: ["500 mg"] },
  drugSubstances: [{ name: "Paracetamol", manufacturer: DEMO_API_MAKER }],
  applicant: { name: DEMO_COMPANY, address: DEMO_APPLICANT_ADDRESS },
  manufacturingSite: { name: DEMO_SITE, address: DEMO_SITE_ADDRESS },
  targetAuthority: "CDSCO",
  applicationType: "approved_drug",
  format: "CTD",
};

/** Section 3.2.P.1 arrives already drafted, to show what a worked Document looks like. */
export const DEMO_DESCRIPTION_AND_COMPOSITION = `# Description
Paracetamol 500 mg tablets are white, capsule-shaped film-coated tablets debossed with "AP 500" on one side and plain on the other.

# Composition
Each film-coated tablet contains Paracetamol IP 500.0 mg, microcrystalline cellulose IP 60.0 mg, pregelatinised starch IP 30.0 mg, povidone K30 IP 8.0 mg, crospovidone IP 12.0 mg, magnesium stearate IP 4.0 mg, and [film-coating system] 18.0 mg.`;

export type LibrarySectionCode = "1.6" | "1.7";

export interface DemoLibraryEntry {
  readonly title: string;
  readonly category: string;
  readonly fileName: string;
  readonly certificate: DemoCertificate;
  /** If set, the demo Dossier links this Library Document into that Section. */
  readonly linkIntoSection?: LibrarySectionCode;
}

export const DEMO_LIBRARY: readonly DemoLibraryEntry[] = [
  {
    title: "GMP certificate — Unit II",
    category: "Site certificate",
    fileName: "gmp-certificate-unit-ii.pdf",
    linkIntoSection: "1.7",
    certificate: {
      heading: "Certificate of Good Manufacturing Practices",
      issuer: "State Licensing Authority (fictional)",
      lines: [
        `This is to certify that ${DEMO_SITE}`,
        DEMO_SITE_ADDRESS,
        "complies with the requirements of Schedule M of the Drugs Rules, 1945",
        "for the manufacture of tablets, capsules and oral liquids.",
        "Certificate No.: GMP/FIC/2026/0142    Valid until: 31-Dec-2028",
      ],
    },
  },
  {
    title: "Manufacturing licence — Unit II",
    category: "Site licence",
    fileName: "manufacturing-licence-unit-ii.pdf",
    linkIntoSection: "1.6",
    certificate: {
      heading: "Licence to Manufacture for Sale of Drugs",
      issuer: "State Licensing Authority (fictional)",
      lines: [
        `Licensee: ${DEMO_COMPANY}`,
        `Premises: ${DEMO_SITE}`,
        "Categories: Tablets (film-coated, uncoated), capsules",
        "Licence No.: FIC-MFG-25-00731    Valid until: 30-Jun-2030",
      ],
    },
  },
  {
    title: "Certificate of analysis — Paracetamol IP, batch VP-2611",
    category: "API vendor CoA",
    fileName: "coa-paracetamol-vp-2611.pdf",
    certificate: {
      heading: "Certificate of Analysis",
      issuer: DEMO_API_MAKER,
      lines: [
        "Product: Paracetamol IP    Batch: VP-2611    Mfg.: 03-2026    Retest: 02-2031",
        "Description: white crystalline powder — complies",
        "Identification (IR): complies",
        "Assay (on dried basis): 99.6% (limit 99.0–101.0%)",
        "4-Aminophenol: 18 ppm (limit NMT 50 ppm)",
        "Loss on drying: 0.12% (limit NMT 0.5%)",
      ],
    },
  },
];
