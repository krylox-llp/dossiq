import { z } from "zod";
import { APPLICATION_TYPES, FORMATS, TARGET_AUTHORITIES } from "@/domain/dossier";

/** Shape of the New Dossier wizard's answers, checked again on the server. */

const text = (max: number) => z.string().trim().max(max);
const required = (label: string, max = 200) => text(max).min(1, `${label} is required`);

export const newDossierSchema = z.object({
  product: z.object({
    name: required("Product name"),
    dosageForm: required("Dosage form", 100),
    strengths: z.array(required("Strength", 50)).min(1, "Add at least one strength").max(10),
  }),
  drugSubstances: z
    .array(z.object({ name: required("Drug substance name"), manufacturer: required("Manufacturer") }))
    .min(1, "Add at least one drug substance")
    .max(5),
  applicant: z.object({ name: required("Applicant name"), address: text(500) }),
  manufacturingSite: z.object({ name: required("Manufacturing site"), address: text(500) }),
  targetAuthority: z.enum(TARGET_AUTHORITIES),
  applicationType: z.enum(APPLICATION_TYPES),
  format: z.enum(FORMATS),
});

export type NewDossierAnswers = z.infer<typeof newDossierSchema>;

const repeatKey = z.string().regex(/^[\w-]{1,64}$/).nullable();

/** Editing sends the same answers plus each substance's / strength's stable key (null for new ones). */
export const editDossierSchema = newDossierSchema
  .extend({
    drugSubstanceKeys: z.array(repeatKey),
    strengthKeys: z.array(repeatKey),
  })
  .refine((value) => value.drugSubstanceKeys.length === value.drugSubstances.length, { message: "Substance keys don’t match." })
  .refine((value) => value.strengthKeys.length === value.product.strengths.length, { message: "Strength keys don’t match." });

export type EditDossierAnswers = z.infer<typeof editDossierSchema>;
