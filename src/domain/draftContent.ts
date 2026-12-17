/**
 * Draft content is stored as TipTap (ProseMirror) JSON. Placeholders
 * (GLOSSARY: Placeholder) are a custom inline node `placeholder` with a
 * `label` attribute, rendered in the editor as a highlighted chip.
 */

export interface TextNode {
  readonly type: "text";
  readonly text: string;
}

export interface PlaceholderNode {
  readonly type: "placeholder";
  readonly attrs: { readonly label: string };
}

/** A line break a human wrote; the editor renders it as `<br>` inside the paragraph. */
export interface HardBreakNode {
  readonly type: "hardBreak";
}

export type InlineNode = TextNode | PlaceholderNode | HardBreakNode;

export interface ParagraphNode {
  readonly type: "paragraph";
  readonly content?: readonly InlineNode[];
}

export interface HeadingNode {
  readonly type: "heading";
  readonly attrs: { readonly level: 2 | 3 };
  readonly content?: readonly InlineNode[];
}

export type BlockNode = ParagraphNode | HeadingNode;

export interface DraftContent {
  readonly type: "doc";
  readonly content: readonly BlockNode[];
}

export const EMPTY_DRAFT_CONTENT: DraftContent = { type: "doc", content: [{ type: "paragraph" }] };

const PLACEHOLDER_PATTERN = /\[([^[\]\n]+)\]/g;

function parseInline(line: string): InlineNode[] {
  const nodes: InlineNode[] = [];
  let cursor = 0;
  for (const match of line.matchAll(PLACEHOLDER_PATTERN)) {
    const start = match.index ?? 0;
    if (start > cursor) nodes.push({ type: "text", text: line.slice(cursor, start) });
    nodes.push({ type: "placeholder", attrs: { label: match[1].trim() } });
    cursor = start + match[0].length;
  }
  if (cursor < line.length) nodes.push({ type: "text", text: line.slice(cursor) });
  return nodes;
}

function paragraph(lines: readonly string[]): ParagraphNode {
  const content: InlineNode[] = [];
  lines.forEach((line, index) => {
    if (index > 0) content.push({ type: "hardBreak" });
    content.push(...parseInline(line));
  });
  return content.length > 0 ? { type: "paragraph", content } : { type: "paragraph" };
}

function heading(level: 2 | 3, text: string): HeadingNode {
  const inline = parseInline(text);
  return inline.length > 0 ? { type: "heading", attrs: { level }, content: inline } : { type: "heading", attrs: { level } };
}

/**
 * Parses boilerplate written as plain text into Draft content.
 *
 * - Blank lines separate paragraphs; the line breaks a human wrote inside a
 *   paragraph stay, as hard breaks (addresses and signature blocks keep their
 *   lines).
 * - `# Title` is a level-2 heading, `## Title` a level-3 heading.
 * - `[label]` becomes a Placeholder.
 */
export function parseBoilerplate(boilerplate: string): DraftContent {
  const blocks: BlockNode[] = [];
  let pending: string[] = [];

  const flushParagraph = () => {
    if (pending.length > 0) blocks.push(paragraph(pending));
    pending = [];
  };

  for (const rawLine of boilerplate.split("\n")) {
    const line = rawLine.trim();
    if (line.length === 0) {
      flushParagraph();
    } else if (line.startsWith("## ")) {
      flushParagraph();
      blocks.push(heading(3, line.slice(3).trim()));
    } else if (line.startsWith("# ")) {
      flushParagraph();
      blocks.push(heading(2, line.slice(2).trim()));
    } else {
      pending.push(line);
    }
  }
  flushParagraph();

  return blocks.length > 0 ? { type: "doc", content: blocks } : EMPTY_DRAFT_CONTENT;
}

/** Labels of every unresolved Placeholder, in document order. */
export function listPlaceholders(content: DraftContent): string[] {
  return content.content.flatMap((blockNode) =>
    (blockNode.content ?? []).flatMap((inline) => (inline.type === "placeholder" ? [inline.attrs.label] : [])),
  );
}



/**
 * Content as edited in the browser: any TipTap (ProseMirror) document. It may
 * hold nodes the boilerplate never produces (tables, lists, marks), so it is
 * validated only for its outer shape and size.
 */
export interface EditorDocument {
  readonly type: "doc";
  readonly content?: readonly unknown[];
}

export const MAX_EDITOR_DOCUMENT_BYTES = 1_000_000;

export class InvalidEditorDocumentError extends Error {
  constructor(reason: string) {
    super(`Invalid editor document: ${reason}`);
    this.name = "InvalidEditorDocumentError";
  }
}

export function assertEditorDocument(value: unknown): asserts value is EditorDocument {
  if (typeof value !== "object" || value === null || (value as { type?: unknown }).type !== "doc") {
    throw new InvalidEditorDocumentError("expected a TipTap document ({ type: 'doc' })");
  }
  const content = (value as { content?: unknown }).content;
  if (content !== undefined && !Array.isArray(content)) throw new InvalidEditorDocumentError("content must be an array");
  if (JSON.stringify(value).length > MAX_EDITOR_DOCUMENT_BYTES) throw new InvalidEditorDocumentError("document is too large");
}

/** Unresolved Placeholders anywhere in a document, including inside tables and lists. */
export function countPlaceholders(node: unknown): number {
  if (typeof node !== "object" || node === null) return 0;
  const { type, content } = node as { type?: unknown; content?: unknown };
  const own = type === "placeholder" ? 1 : 0;
  return own + (Array.isArray(content) ? content.reduce((sum: number, child) => sum + countPlaceholders(child), 0) : 0);
}
