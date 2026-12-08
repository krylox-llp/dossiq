import { describe, expect, it } from "vitest";
import { InvalidPdfError, MAX_PDF_BYTES } from "@/domain/documents/pdf";
import { NotFoundError } from "./dossiers";
import { DocumentLockedError, PdfDocuments } from "./pdfDocuments";
import type { PdfFetcher, PdfStorage } from "./ports";
import { InMemoryDossiers, TEST_ORG } from "./testing/inMemoryDossiers";

const ACTOR = { id: "00000000-0000-4000-8000-000000000001", name: "Priya Sharma" };
const UPLOAD_ID = "33333333-3333-4333-8333-333333333333";
const PDF = new TextEncoder().encode("%PDF-1.7 test");

class FakeStorage implements PdfStorage {
  readonly files = new Map<string, Uint8Array>();
  readonly removed: string[] = [];
  async createUploadTarget(path: string) {
    return { bucket: "documents", path, token: "tok" };
  }
  async download(path: string) {
    const file = this.files.get(path);
    if (!file) throw new Error("missing");
    return file;
  }
  async upload(path: string, bytes: Uint8Array) {
    this.files.set(path, bytes);
  }
  async remove(path: string) {
    this.removed.push(path);
    this.files.delete(path);
  }
  async removeFolder() {}
  async signedUrls(path: string, fileName: string) {
    return { view: `https://s/${path}`, download: `https://s/${path}?download=${fileName}` };
  }
}

function setup(fetched: Uint8Array = PDF) {
  const repo = new InMemoryDossiers();
  const storage = new FakeStorage();
  const fetches: string[] = [];
  const fetcher: PdfFetcher = { fetch: async (url) => (fetches.push(url.toString()), fetched) };
  return { repo, storage, fetches, pdfs: new PdfDocuments(repo, storage, fetcher, () => UPLOAD_ID) };
}

const pathFor = (documentId: string) => `dossiers/11111111-1111-4111-8111-111111111111/documents/${documentId}/${UPLOAD_ID}.pdf`;
const DOC = "22222222-2222-4222-8222-222222222222";

describe("PdfDocuments upload", () => {
  it("creates the Document for a PDF section, issues an upload target, then attaches the verified PDF", async () => {
    const { repo, storage, pdfs } = setup();
    repo.addSection("pdf-section", "pdf");
    const target = await pdfs.prepareUpload(TEST_ORG, "pdf-section", 1000);
    expect(target).toEqual({ bucket: "documents", path: pathFor("doc-for-pdf-section"), token: "tok" });

    storage.files.set(target.path, PDF);
    await pdfs.completeUpload(TEST_ORG, ACTOR, "pdf-section", target.path, "C:\\GMP cert.PDF");
    expect(repo.pdfUpdates[0]).toMatchObject({
      documentId: "doc-for-pdf-section",
      source: "upload",
      status: "drafted",
      pdf: { fileName: "GMP cert.pdf", sourceUrl: null, sizeBytes: PDF.byteLength },
    });
  });

  it("rejects oversized files before upload, and deletes an uploaded file that isn't a PDF", async () => {
    const { repo, storage, pdfs } = setup();
    repo.addSection("s", "draft", { id: DOC, status: "drafted" });
    await expect(pdfs.prepareUpload(TEST_ORG, "s", MAX_PDF_BYTES + 1)).rejects.toThrow(InvalidPdfError);

    storage.files.set(pathFor(DOC), new TextEncoder().encode("<html>"));
    await expect(pdfs.completeUpload(TEST_ORG, ACTOR, "s", pathFor(DOC), "x.pdf")).rejects.toThrow(/isn’t a PDF/);
    expect(storage.removed).toEqual([pathFor(DOC)]);
    expect(repo.pdfUpdates).toEqual([]);
  });

  it("refuses a path issued for another document", async () => {
    const { repo, pdfs } = setup();
    repo.addSection("s", "draft", { id: DOC, status: "drafted" });
    const other = pathFor("44444444-4444-4444-8444-444444444444");
    await expect(pdfs.completeUpload(TEST_ORG, ACTOR, "s", other, "x.pdf")).rejects.toThrow(/doesn’t belong/);
  });

  it("refuses documents in review, and sections in another organisation or folders", async () => {
    const { repo, pdfs } = setup();
    repo.addSection("locked", "draft", { id: DOC, status: "in_review" });
    repo.addSection("folder", "group");
    await expect(pdfs.prepareUpload(TEST_ORG, "locked", 10)).rejects.toThrow(DocumentLockedError);
    await expect(pdfs.prepareUpload("other-org", "locked", 10)).rejects.toThrow(NotFoundError);
    await expect(pdfs.prepareUpload(TEST_ORG, "folder", 10)).rejects.toThrow(NotFoundError);
  });
});

describe("PdfDocuments link import", () => {
  it("keeps a copy of the linked PDF and records the link", async () => {
    const { repo, storage, fetches, pdfs } = setup();
    repo.addSection("s", "draft", { id: DOC, status: "approved" });
    await pdfs.importFromLink(TEST_ORG, ACTOR, "s", "https://supplier.example/certs/GMP%20cert.pdf");
    expect(fetches).toEqual(["https://supplier.example/certs/GMP%20cert.pdf"]);
    expect(storage.files.get(pathFor(DOC))).toEqual(PDF);
    expect(repo.pdfUpdates[0]).toMatchObject({
      source: "link",
      status: "drafted",
      pdf: { fileName: "GMP cert.pdf", sourceUrl: "https://supplier.example/certs/GMP%20cert.pdf" },
    });
  });

  it("rejects bad links and non-PDF responses without storing anything", async () => {
    const { repo, storage, pdfs } = setup(new TextEncoder().encode("<html>not a pdf"));
    repo.addSection("s", "draft", { id: DOC, status: "drafted" });
    await expect(pdfs.importFromLink(TEST_ORG, ACTOR, "s", "file:///etc/passwd")).rejects.toThrow(InvalidPdfError);
    await expect(pdfs.importFromLink(TEST_ORG, ACTOR, "s", "https://x.example/page")).rejects.toThrow(/isn’t a PDF/);
    expect(storage.files.size).toBe(0);
    expect(repo.pdfUpdates).toEqual([]);
  });
});

describe("PdfDocuments switching and viewing", () => {
  it("creates a blank written Document for a PDF section on request", async () => {
    const { repo, pdfs } = setup();
    repo.addSection("pdf-section", "pdf");
    await pdfs.writeInstead(TEST_ORG, "pdf-section");
    expect((await repo.section(TEST_ORG, "pdf-section"))?.document).toEqual({ id: "doc-for-pdf-section", status: "empty" });
  });

  it("switches back to the written draft and gives view links for the PDF", async () => {
    const { repo, storage, pdfs } = setup();
    repo.addSection("s", "draft", { id: DOC, status: "drafted" });
    storage.files.set(pathFor(DOC), PDF);
    await pdfs.completeUpload(TEST_ORG, ACTOR, "s", pathFor(DOC), "cert.pdf");
    await expect(pdfs.viewLinks(TEST_ORG, DOC)).resolves.toEqual({
      view: `https://s/${pathFor(DOC)}`,
      download: `https://s/${pathFor(DOC)}?download=cert.pdf`,
    });
    await pdfs.useWrittenDraft(TEST_ORG, DOC);
    expect((await repo.document(TEST_ORG, DOC))?.source).toBe("draft");
  });
});
