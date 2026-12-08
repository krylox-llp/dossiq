import { describe, expect, it } from "vitest";
import { EMPTY_DRAFT_CONTENT } from "../draftContent";
import { asSectionKey } from "../ids";
import {
  SectionHasNoDraftError,
  SectionNotFoundError,
  addPlannedDocument,
  findSectionByCode,
  replacePlannedDraft,
  type TemplateStructurePlan,
} from "./plan";

const section = (key: string, code: string) => ({
  key: asSectionKey(key),
  parentKey: null,
  code,
  title: code,
  position: 0,
  required: true,
  documents: [],
});

const plan: TemplateStructurePlan = { sections: [section("/a#0", "A"), section("/a#1", "A"), section("/b", "B")] };

describe("Template Structure plan lookups", () => {
  it("reports an ambiguous code with its match count", () => {
    expect(() => findSectionByCode(plan, "A")).toThrow(
      expect.objectContaining({ name: "SectionNotFoundError", lookup: { by: "code", code: "A" }, matches: 2 }),
    );
  });

  it("reports an unknown key as a key lookup", () => {
    const error = (() => {
      try {
        addPlannedDocument(plan, asSectionKey("/nope"), { kind: "draft", title: "x", content: EMPTY_DRAFT_CONTENT, status: "empty" });
      } catch (caught) {
        return caught;
      }
    })();
    expect(error).toBeInstanceOf(SectionNotFoundError);
    expect(error).toMatchObject({ lookup: { by: "key", key: "/nope" }, matches: 0 });
  });

  it("refuses to replace a Draft in a Section without one", () => {
    expect(() => replacePlannedDraft(plan, asSectionKey("/b"), EMPTY_DRAFT_CONTENT, "drafted")).toThrow(SectionHasNoDraftError);
  });

  it("does not mutate the original plan", () => {
    const next = addPlannedDocument(plan, asSectionKey("/b"), { kind: "draft", title: "x", content: EMPTY_DRAFT_CONTENT, status: "empty" });
    expect(findSectionByCode(next, "B").documents).toHaveLength(1);
    expect(findSectionByCode(plan, "B").documents).toHaveLength(0);
  });
});
