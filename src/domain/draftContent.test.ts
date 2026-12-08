import { describe, expect, it } from "vitest";
import {
  assertEditorDocument,
  countPlaceholders,
  EMPTY_DRAFT_CONTENT,
  InvalidEditorDocumentError,
  listPlaceholders,
  MAX_EDITOR_DOCUMENT_BYTES,
  parseBoilerplate,
} from "./draftContent";

describe("parseBoilerplate", () => {
  it("turns [labels] into Placeholder nodes between text", () => {
    expect(parseBoilerplate("Packed in [blister type] blisters of [n] tablets.")).toEqual({
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            { type: "text", text: "Packed in " },
            { type: "placeholder", attrs: { label: "blister type" } },
            { type: "text", text: " blisters of " },
            { type: "placeholder", attrs: { label: "n" } },
            { type: "text", text: " tablets." },
          ],
        },
      ],
    });
  });

  it("splits paragraphs on blank lines, joins wrapped lines and reads headings", () => {
    const content = parseBoilerplate("# Description\nWhite tablets\ndebossed.\n\n## Detail\n[x]");
    expect(content.content).toEqual([
      { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Description" }] },
      { type: "paragraph", content: [{ type: "text", text: "White tablets debossed." }] },
      { type: "heading", attrs: { level: 3 }, content: [{ type: "text", text: "Detail" }] },
      { type: "paragraph", content: [{ type: "placeholder", attrs: { label: "x" } }] },
    ]);
  });

  it("returns an empty Draft for blank boilerplate", () => {
    expect(parseBoilerplate("  \n\n ")).toEqual(EMPTY_DRAFT_CONTENT);
  });

  it("lists Placeholders in document order", () => {
    expect(listPlaceholders(parseBoilerplate("# [a]\n\nText [b] and [c]"))).toEqual(["a", "b", "c"]);
  });
});

describe("editor documents", () => {
  it("counts placeholders at any depth", () => {
    const doc = {
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "placeholder", attrs: { label: "a" } }] },
        { type: "table", content: [{ type: "tableRow", content: [{ type: "tableCell", content: [{ type: "paragraph", content: [{ type: "placeholder", attrs: { label: "b" } }] }] }] }] },
      ],
    };
    expect(countPlaceholders(doc)).toBe(2);
    expect(countPlaceholders(null)).toBe(0);
  });

  it("accepts TipTap documents and rejects anything else", () => {
    expect(() => assertEditorDocument({ type: "doc", content: [] })).not.toThrow();
    expect(() => assertEditorDocument({ type: "paragraph" })).toThrow(InvalidEditorDocumentError);
    expect(() => assertEditorDocument({ type: "doc", content: "x" })).toThrow(InvalidEditorDocumentError);
    expect(() => assertEditorDocument({ type: "doc", content: ["x".repeat(MAX_EDITOR_DOCUMENT_BYTES)] })).toThrow(/too large/);
  });
});
