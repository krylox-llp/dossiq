import type { TargetAuthority } from "../dossier";
import type { DossierTemplate } from "../templateStructure/template";
import { cdscoModule1 } from "./cdsco/module1";
import { cdscoModule2 } from "./cdsco/module2";
import { cdscoModule3 } from "./cdsco/module3";
import { cdscoModule4, cdscoModule5 } from "./cdsco/module4and5";

export const cdscoTemplate: DossierTemplate = {
  targetAuthority: "CDSCO",
  modules: [cdscoModule1, cdscoModule2, cdscoModule3, cdscoModule4, cdscoModule5],
};

const TEMPLATES: Record<TargetAuthority, DossierTemplate> = { CDSCO: cdscoTemplate };

export function templateFor(targetAuthority: TargetAuthority): DossierTemplate {
  return TEMPLATES[targetAuthority];
}
