import { describe, expect, it } from "vitest";
import { StatusTransitionError, canTransitionDocumentStatus, transitionDocumentStatus } from "./documentStatus";

describe("transitionDocumentStatus", () => {
  it("walks the happy path: edit → submit → approve", () => {
    expect(transitionDocumentStatus("empty", "edit", "author").to).toBe("drafted");
    expect(transitionDocumentStatus("drafted", "submit_for_review", "author").to).toBe("in_review");
    expect(transitionDocumentStatus("in_review", "approve", "reviewer").to).toBe("approved");
  });

  it("lets a Reviewer request changes and the Author resubmit", () => {
    expect(transitionDocumentStatus("in_review", "request_changes", "reviewer").to).toBe("changes_requested");
    expect(transitionDocumentStatus("changes_requested", "submit_for_review", "author").to).toBe("in_review");
  });

  it("sends an edited Approved Document back to Drafted and marks the approval superseded", () => {
    const transition = transitionDocumentStatus("approved", "edit", "author");
    expect(transition).toMatchObject({ from: "approved", to: "drafted", supersedesApproval: true });
  });

  it("does not mark ordinary edits as superseding an approval", () => {
    expect(transitionDocumentStatus("drafted", "edit", "author").supersedesApproval).toBe(false);
  });

  it("locks a Document while it is in review", () => {
    expect(() => transitionDocumentStatus("in_review", "edit", "author")).toThrow(StatusTransitionError);
  });

  it("enforces roles", () => {
    expect(() => transitionDocumentStatus("in_review", "approve", "author")).toThrow(/only a reviewer/);
    expect(() => transitionDocumentStatus("drafted", "submit_for_review", "reviewer")).toThrow(/only a author/);
    expect(canTransitionDocumentStatus("in_review", "approve", "reviewer")).toBe(true);
    expect(canTransitionDocumentStatus("empty", "submit_for_review", "author")).toBe(false);
  });
});
