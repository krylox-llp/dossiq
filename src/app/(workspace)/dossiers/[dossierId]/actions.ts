"use server";

import { NotFoundError } from "@/application/dossiers";
import { DocumentLockedError } from "@/application/pdfDocuments";
import { InvalidPdfError } from "@/domain/documents/pdf";
import { StatusTransitionError, type DocumentStatus } from "@/domain/documentStatus";
import { InvalidEditorDocumentError, MAX_EDITOR_DOCUMENT_BYTES } from "@/domain/draftContent";
import { requireActor } from "@/infrastructure/auth/serverAuth";
import { container, DEMO_ORGANISATION } from "@/infrastructure/container";

export type SaveResult =
  | { readonly ok: true; readonly status: DocumentStatus; readonly unresolvedPlaceholders: number; readonly savedAt: string }
  | { readonly ok: false; readonly error: string };

/**
 * `contentJson` is the editor document as a JSON string: ProseMirror builds
 * node attributes as prototype-less objects, which server-action
 * serialisation silently drops (Placeholder labels, heading levels, links).
 */
export async function saveDraft(documentId: string, contentJson: string): Promise<SaveResult> {
  if (typeof contentJson !== "string" || contentJson.length > MAX_EDITOR_DOCUMENT_BYTES) {
    return { ok: false, error: "The document is too large to save." };
  }
  let content: unknown;
  try {
    content = JSON.parse(contentJson);
  } catch {
    return { ok: false, error: "The document couldn’t be read. Reload and try again." };
  }
  try {
    const saved = await container().saveDraft.execute(DEMO_ORGANISATION.id, await requireActor(), documentId, content);
    return { ok: true, ...saved, savedAt: new Date().toISOString() };
  } catch (error) {
    if (error instanceof StatusTransitionError) return { ok: false, error: "This document is in review and can’t be edited." };
    if (error instanceof NotFoundError) return { ok: false, error: "This document no longer exists." };
    if (error instanceof InvalidEditorDocumentError) return { ok: false, error: "The document couldn’t be read. Reload and try again." };
    console.error("saveDraft failed", error);
    return { ok: false, error: "Couldn’t save. Check your connection and try again." };
  }
}

export type AssistantResult = { readonly ok: true; readonly text: string } | { readonly ok: false; readonly error: string };

export async function askAssistant(documentId: string, prompt: string): Promise<AssistantResult> {
  try {
    await requireActor();
    return { ok: true, text: await container().askAssistant.execute(DEMO_ORGANISATION.id, documentId, String(prompt)) };
  } catch (error) {
    console.error("askAssistant failed", error);
    return { ok: false, error: "The Assistant couldn’t answer. Please try again." };
  }
}

export type ActionResult = { readonly ok: true } | { readonly ok: false; readonly error: string };
export type UploadTargetResult =
  | { readonly ok: true; readonly bucket: string; readonly path: string; readonly token: string }
  | { readonly ok: false; readonly error: string };

const NOT_CONFIGURED = "PDF storage isn’t set up yet (SUPABASE_SERVICE_ROLE_KEY is missing).";

/** Friendly message for anything a PDF action can throw. */
function pdfError(error: unknown, fallback: string): string {
  if (error instanceof InvalidPdfError || error instanceof DocumentLockedError) return error.message;
  if (error instanceof NotFoundError) return "This section no longer exists.";
  console.error(fallback, error);
  return fallback;
}

export async function preparePdfUpload(sectionId: string, sizeBytes: number): Promise<UploadTargetResult> {
  const pdfs = container().pdfDocuments;
  if (!pdfs) return { ok: false, error: NOT_CONFIGURED };
  try {
    await requireActor();
    return { ok: true, ...(await pdfs.prepareUpload(DEMO_ORGANISATION.id, String(sectionId), Number(sizeBytes))) };
  } catch (error) {
    return { ok: false, error: pdfError(error, "The upload couldn’t be started. Please try again.") };
  }
}

export async function completePdfUpload(sectionId: string, path: string, fileName: string): Promise<ActionResult> {
  const pdfs = container().pdfDocuments;
  if (!pdfs) return { ok: false, error: NOT_CONFIGURED };
  try {
    await pdfs.completeUpload(DEMO_ORGANISATION.id, await requireActor(), String(sectionId), String(path), String(fileName));
    return { ok: true };
  } catch (error) {
    return { ok: false, error: pdfError(error, "The PDF couldn’t be saved. Please try again.") };
  }
}

export async function importPdfFromLink(sectionId: string, url: string): Promise<ActionResult> {
  const pdfs = container().pdfDocuments;
  if (!pdfs) return { ok: false, error: NOT_CONFIGURED };
  try {
    await pdfs.importFromLink(DEMO_ORGANISATION.id, await requireActor(), String(sectionId), String(url));
    return { ok: true };
  } catch (error) {
    return { ok: false, error: pdfError(error, "The PDF couldn’t be imported from that link.") };
  }
}

export async function switchToWrittenDraft(documentId: string): Promise<ActionResult> {
  const pdfs = container().pdfDocuments;
  if (!pdfs) return { ok: false, error: NOT_CONFIGURED };
  try {
    await requireActor();
    await pdfs.useWrittenDraft(DEMO_ORGANISATION.id, String(documentId));
    return { ok: true };
  } catch (error) {
    return { ok: false, error: pdfError(error, "Couldn’t switch to the written draft.") };
  }
}

export async function writeInstead(sectionId: string): Promise<ActionResult> {
  const pdfs = container().pdfDocuments;
  if (!pdfs) return { ok: false, error: NOT_CONFIGURED };
  try {
    await requireActor();
    await pdfs.writeInstead(DEMO_ORGANISATION.id, String(sectionId));
    return { ok: true };
  } catch (error) {
    return { ok: false, error: pdfError(error, "Couldn’t start a written draft.") };
  }
}
