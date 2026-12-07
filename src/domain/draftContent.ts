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

export type InlineNode = TextNode | PlaceholderNode;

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

function block(type: "paragraph" | "heading", text: string, level?: 2 | 3): BlockNode {
  const inline = parseInline(text);
  const content = inline.length > 0 ? { content: inline } : {};
  return type === "heading"
    ? { type: "heading", attrs: { level: level ?? 2 }, ...content }
    : { type: "paragraph", ...content };
}

/**
 * Parses boilerplate written as plain text into Draft content.
 *
 * - Blank lines separate paragraphs; consecutive lines join with a space.
 * - `# Title` is a level-2 heading, `## Title` a level-3 heading.
 * - `[label]` becomes a Placeholder.
 */
export function parseBoilerplate(boilerplate: string): DraftContent {
  const blocks: BlockNode[] = [];
  let pending: string[] = [];

  const flushParagraph = () => {
    if (pending.length > 0) blocks.push(block("paragraph", pending.join(" ")));
    pending = [];
  };

  for (const rawLine of boilerplate.split("\n")) {
    const line = rawLine.trim();
    if (line.length === 0) {
      flushParagraph();
    } else if (line.startsWith("## ")) {
      flushParagraph();
      blocks.push(block("heading", line.slice(3).trim(), 3));
    } else if (line.startsWith("# ")) {
      flushParagraph();
      blocks.push(block("heading", line.slice(2).trim(), 2));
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
