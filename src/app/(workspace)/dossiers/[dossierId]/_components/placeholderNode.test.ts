// @vitest-environment jsdom
import { Editor } from "@tiptap/react";
import { TableKit } from "@tiptap/extension-table";
import { CharacterCount } from "@tiptap/extensions";
import StarterKit from "@tiptap/starter-kit";
import { describe, expect, it } from "vitest";
import { parseBoilerplate } from "@/domain/draftContent";
import { PlaceholderNode } from "./placeholderNode";

function editorWith(content: object) {
  return new Editor({
    extensions: [StarterKit.configure({ heading: { levels: [2, 3] } }), TableKit, CharacterCount, PlaceholderNode],
    content,
  });
}

describe("PlaceholderNode in the editor", () => {
  it("keeps placeholder labels when content is loaded and saved", () => {
    const editor = editorWith(parseBoilerplate("Dear [applicant name], at [address]."));
    console.log(JSON.stringify(editor.getJSON()));
    const placeholders = JSON.stringify(editor.getJSON()).match(/"type":"placeholder"[^}]*}/g);
    expect(placeholders).toEqual(['"type":"placeholder","attrs":{"label":"applicant name"}', '"type":"placeholder","attrs":{"label":"address"}']);
    editor.destroy();
  });

  it("keeps hard breaks and every placeholder label in a multi-line paragraph", () => {
    const editor = editorWith(parseBoilerplate("Yours faithfully,\n[Name of authorised signatory]\n[Designation]"));
    const json = JSON.stringify(editor.getJSON());
    expect(json).toContain('"type":"hardBreak"');
    expect(json.match(/"type":"placeholder"[^}]*}/g)).toEqual([
      '"type":"placeholder","attrs":{"label":"Name of authorised signatory"}',
      '"type":"placeholder","attrs":{"label":"Designation"}',
    ]);
    editor.destroy();
  });

  it("builds node attrs without a prototype, which server-action serialisation drops (so content is sent as a JSON string)", () => {
    const editor = editorWith(parseBoilerplate("# Heading\n\nDear [applicant name]."));
    const json = editor.getJSON() as { content: { attrs?: object; content?: { attrs?: object }[] }[] };
    expect(Object.getPrototypeOf(json.content[0].attrs)).toBeNull();
    const sent = JSON.parse(JSON.stringify(json));
    expect(sent.content[0].attrs).toEqual({ level: 2 });
    expect(sent.content[1].content[1].attrs).toEqual({ label: "applicant name" });
    editor.destroy();
  });

  it.each([
    ["insertContent(blocks)", (e: Editor) => e.chain().focus().insertContent(parseBoilerplate("Packed in [blister type].").content as object[]).run()],
    ["setContent(doc)", (e: Editor) => e.chain().focus().setContent(parseBoilerplate("Packed in [blister type].") as object, { emitUpdate: true }).run()],
    ["paste HTML", (e: Editor) => e.chain().focus().insertContent('<p>Packed in <span data-placeholder="" data-label="blister type">[blister type]</span></p>').run()],
  ])("keeps labels after %s", (_name, apply) => {
    const editor = editorWith({ type: "doc", content: [{ type: "paragraph" }] });
    apply(editor);
    const json = JSON.stringify(editor.getJSON());
    console.log(_name, json);
    expect(json).toContain('"label":"blister type"');
    editor.destroy();
  });
});
