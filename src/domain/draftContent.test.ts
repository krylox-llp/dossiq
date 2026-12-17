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

  it("splits paragraphs on blank lines, keeps the line breaks a human wrote and reads headings", () => {
    const content = parseBoilerplate("# Description\nWhite tablets\ndebossed.\n\n## Detail\n[x]");
    expect(content.content).toEqual([
      { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Description" }] },
      {
        type: "paragraph",
        content: [{ type: "text", text: "White tablets" }, { type: "hardBreak" }, { type: "text", text: "debossed." }],
      },
      { type: "heading", attrs: { level: 3 }, content: [{ type: "text", text: "Detail" }] },
      { type: "paragraph", content: [{ type: "placeholder", attrs: { label: "x" } }] },
    ]);
  });

  it("keeps an address block's lines in one paragraph, separated by hard breaks", () => {
    expect(parseBoilerplate("Acme Pharma Pvt Ltd\nPlot 12, Industrial Area\nHyderabad 500032")).toEqual({
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            { type: "text", text: "Acme Pharma Pvt Ltd" },
            { type: "hardBreak" },
            { type: "text", text: "Plot 12, Industrial Area" },
            { type: "hardBreak" },
            { type: "text", text: "Hyderabad 500032" },
          ],
        },
      ],
    });
  });

  it("returns an empty Draft for blank boilerplate", () => {
    expect(parseBoilerplate("  \n\n ")).toEqual(EMPTY_DRAFT_CONTENT);
  });

  it("lists Placeholders in document order", () => {
    expect(listPlaceholders(parseBoilerplate("# [a]\n\nText [b] and [c]"))).toEqual(["a", "b", "c"]);
  });

  it("lists every Placeholder on every line of a hard-broken paragraph", () => {
    expect(listPlaceholders(parseBoilerplate("Yours faithfully,\n[Name of authorised signatory]\n[Designation] — [applicant name]"))).toEqual([
      "Name of authorised signatory",
      "Designation",
      "applicant name",
    ]);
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
