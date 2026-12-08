"use server";

import { DASHBOARD_PATH } from "@/app/routes";
import { revalidatePath } from "next/cache";
import { ConfirmationMismatchError, EditNeedsConfirmationError, type EditAnswers, type EditImpact } from "@/application/dossierAdmin";
import { NotFoundError } from "@/application/dossiers";
import { InvalidDossierInputsError } from "@/domain/dossier";
import { requireActor } from "@/infrastructure/auth/serverAuth";
import { container, DEMO_ORGANISATION } from "@/infrastructure/container";
import { editDossierSchema } from "./new/schema";

export type Result<T = object> = ({ readonly ok: true } & T) | { readonly ok: false; readonly error: string };

type ParsedEdit = { ok: true; answers: EditAnswers } | { ok: false; error: string };

function parseEdit(payload: unknown): ParsedEdit {
  const parsed = editDossierSchema.safeParse(payload);
  if (!parsed.success) return { ok: false, error: parsed.error.issues.map((issue) => issue.message).join(" ") };
  const { drugSubstanceKeys, strengthKeys, ...inputs } = parsed.data;
  return { ok: true, answers: { inputs, drugSubstanceKeys, strengthKeys } };
}

function failure(error: unknown, fallback: string): { ok: false; error: string } {
  if (error instanceof NotFoundError) return { ok: false, error: "This dossier no longer exists." };
  if (error instanceof InvalidDossierInputsError) return { ok: false, error: error.problems.join("; ") };
  if (error instanceof ConfirmationMismatchError) return { ok: false, error: error.message };
  console.error(fallback, error);
  return { ok: false, error: fallback };
}

export async function previewDossierEdit(dossierId: string, payload: unknown): Promise<Result<{ impact: EditImpact }>> {
  const edit = parseEdit(payload);
  if (!edit.ok) return edit;
  try {
    await requireActor();
    return { ok: true, impact: await container().dossierAdmin.previewEdit(DEMO_ORGANISATION.id, String(dossierId), edit.answers) };
  } catch (error) {
    return failure(error, "The changes couldn’t be checked. Please try again.");
  }
}

export async function saveDossierEdit(dossierId: string, payload: unknown, confirmedLosingWork: boolean): Promise<Result<{ needsConfirmation?: boolean }>> {
  const edit = parseEdit(payload);
  if (!edit.ok) return edit;
  try {
    await requireActor();
    await container().dossierAdmin.applyEdit(DEMO_ORGANISATION.id, String(dossierId), edit.answers, confirmedLosingWork === true);
    revalidatePath(DASHBOARD_PATH);
    return { ok: true };
  } catch (error) {
    if (error instanceof EditNeedsConfirmationError) return { ok: false, error: "Confirm that the listed sections can be deleted." };
    return failure(error, "The changes couldn’t be saved. Please try again.");
  }
}

export async function trashDossier(dossierId: string): Promise<Result> {
  try {
    await requireActor();
    if (!(await container().dossierAdmin.trash(DEMO_ORGANISATION.id, String(dossierId)))) return { ok: false, error: "This dossier no longer exists." };
    revalidatePath(DASHBOARD_PATH);
    return { ok: true };
  } catch (error) {
    return failure(error, "The dossier couldn’t be moved to the Trash.");
  }
}

export async function restoreDossier(dossierId: string): Promise<Result> {
  try {
    await requireActor();
    if (!(await container().dossierAdmin.restore(DEMO_ORGANISATION.id, String(dossierId)))) return { ok: false, error: "This dossier isn’t in the Trash." };
    revalidatePath(DASHBOARD_PATH);
    revalidatePath("/trash");
    return { ok: true };
  } catch (error) {
    return failure(error, "The dossier couldn’t be restored.");
  }
}

export async function deleteDossierPermanently(dossierId: string, typedName: string): Promise<Result> {
  try {
    await requireActor();
    await container().dossierAdmin.deletePermanently(DEMO_ORGANISATION.id, String(dossierId), String(typedName));
    revalidatePath("/trash");
    return { ok: true };
  } catch (error) {
    return failure(error, "The dossier couldn’t be deleted.");
  }
}
