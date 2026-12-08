"use server";

import { redirect } from "next/navigation";
import { InvalidDossierInputsError } from "@/domain/dossier";
import { requireActor } from "@/infrastructure/auth/serverAuth";
import { container, DEMO_ORGANISATION } from "@/infrastructure/container";
import { newDossierSchema } from "./schema";

export interface CreateDossierResult {
  readonly errors: readonly string[];
}

export async function createDossier(answers: unknown): Promise<CreateDossierResult> {
  const parsed = newDossierSchema.safeParse(answers);
  if (!parsed.success) return { errors: parsed.error.issues.map((issue) => issue.message) };

  let dossierId: string;
  try {
    dossierId = await container().createDossier.execute(DEMO_ORGANISATION.id, await requireActor(), parsed.data);
  } catch (error) {
    if (error instanceof InvalidDossierInputsError) return { errors: [...error.problems] };
    console.error("createDossier failed", error);
    return { errors: ["The dossier couldn’t be created. Please try again."] };
  }
  redirect(`/dossiers/${dossierId}`);
}
