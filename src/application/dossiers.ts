import { transitionDocumentStatus } from "@/domain/documentStatus";
import type { NewDossierInputs, TargetAuthority } from "@/domain/dossier";
import { assertEditorDocument, countPlaceholders } from "@/domain/draftContent";
import { generateTemplateStructure } from "@/domain/templateStructure/generateTemplateStructure";
import type { DossierTemplate } from "@/domain/templateStructure/template";
import { classifyPlan, type Workspace } from "@/domain/workspace/workspace";
import type { Actor, Assistant, AssistantRequest, DossierRepository, DraftDocument } from "./ports";

/** Use cases behind the New Dossier wizard and the editor workspace. */

export class NotFoundError extends Error {
  constructor(what: string) {
    super(`${what} not found`);
    this.name = "NotFoundError";
  }
}

export class CreateDossier {
  constructor(
    private readonly templateFor: (authority: TargetAuthority) => DossierTemplate,
    private readonly dossiers: DossierRepository,
    private readonly newKey: () => string = () => crypto.randomUUID().slice(0, 8),
  ) {}

  /** Lays out the full CTD structure for the product and stores it. Returns the new Dossier's id. */
  async execute(organisationId: string, actor: Actor, inputs: NewDossierInputs): Promise<string> {
    const repeatKeys = {
      drugSubstances: inputs.drugSubstances.map(() => this.newKey()),
      strengths: inputs.product.strengths.map(() => this.newKey()),
    };
    const plan = generateTemplateStructure(this.templateFor(inputs.targetAuthority), inputs, repeatKeys);
    return this.dossiers.create({ organisationId, createdBy: actor, inputs, repeatKeys, sections: classifyPlan(plan) });
  }
}

export class OpenWorkspace {
  constructor(private readonly dossiers: DossierRepository) {}

  async execute(organisationId: string, dossierId: string): Promise<Workspace> {
    const workspace = await this.dossiers.workspace(organisationId, dossierId);
    if (!workspace) throw new NotFoundError("Dossier");
    return workspace;
  }

  async document(organisationId: string, documentId: string): Promise<DraftDocument> {
    const document = await this.dossiers.document(organisationId, documentId);
    if (!document) throw new NotFoundError("Document");
    return document;
  }
}

export interface SavedDraft {
  readonly status: DraftDocument["status"];
  readonly unresolvedPlaceholders: number;
}

export class SaveDraft {
  constructor(private readonly dossiers: DossierRepository) {}

  /**
   * Saves an author's edit. Editing moves the Document to Drafted (an Approved
   * Document loses its approval); a Document in review is locked.
   */
  async execute(organisationId: string, actor: Actor, documentId: string, content: unknown): Promise<SavedDraft> {
    assertEditorDocument(content);
    const current = await this.dossiers.document(organisationId, documentId);
    if (!current) throw new NotFoundError("Document");

    const transition = transitionDocumentStatus(current.status, "edit", "author");
    const unresolvedPlaceholders = countPlaceholders(content);
    await this.dossiers.saveDraft(organisationId, {
      documentId,
      content,
      status: transition.to,
      unresolvedPlaceholders,
      actor,
      activity: transition.from !== transition.to ? "drafted" : null,
    });
    return { status: transition.to, unresolvedPlaceholders };
  }
}

export const MAX_PROMPT_LENGTH = 4_000;

export class AskAssistant {
  constructor(
    private readonly assistant: Assistant,
    private readonly dossiers: DossierRepository,
  ) {}

  /** Asks the Assistant to write for a Document; the Section and product come from storage, not the caller. */
  async execute(organisationId: string, documentId: string, prompt: string): Promise<string> {
    const trimmed = prompt.trim();
    if (!trimmed) throw new Error("Prompt is empty");
    const document = await this.dossiers.document(organisationId, documentId);
    if (!document) throw new NotFoundError("Document");
    const request: AssistantRequest = {
      prompt: trimmed.slice(0, MAX_PROMPT_LENGTH),
      sectionCode: document.sectionCode,
      sectionTitle: document.sectionTitle,
      productName: document.productName,
    };
    return this.assistant.reply(request);
  }
}
