import { describe, expect, it } from "vitest";
import {
  assertImportableUrl,
  assertPdf,
  fileNameFromUrl,
  InvalidPdfError,
  isPdfPathFor,
  MAX_PDF_BYTES,
  pdfFileName,
  pdfStoragePath,
} from "./pdf";

const enc = (text: string) => new TextEncoder().encode(text);
const D = "11111111-1111-4111-8111-111111111111";
const DOC = "22222222-2222-4222-8222-222222222222";
const UP = "33333333-3333-4333-8333-333333333333";

describe("pdf rules", () => {
  it("accepts PDFs and rejects empty, oversized or non-PDF files", () => {
    expect(() => assertPdf(enc("%PDF-1.7 …"))).not.toThrow();
    expect(() => assertPdf(new Uint8Array())).toThrow(/empty/);
    expect(() => assertPdf(enc("<html>"))).toThrow(InvalidPdfError);
    const big = new Uint8Array(MAX_PDF_BYTES + 1);
    big.set(enc("%PDF-"));
    expect(() => assertPdf(big)).toThrow(/25 MB/);
  });

  it("cleans file names", () => {
    expect(pdfFileName("C:\\\\certs\\\\GMP: cert?.PDF")).toBe("GMP cert.pdf");
    expect(pdfFileName("")).toBe("document.pdf");
    expect(fileNameFromUrl("https://x.example/a/GMP%20cert.pdf?x=1")).toBe("GMP cert.pdf");
    expect(fileNameFromUrl("https://x.example/")).toBe("document.pdf");
  });

  it("issues per-document paths and recognises only those", () => {
    const path = pdfStoragePath(D, DOC, UP);
    expect(isPdfPathFor(path, D, DOC)).toBe(true);
    expect(isPdfPathFor(path, D, "44444444-4444-4444-8444-444444444444")).toBe(false);
    expect(isPdfPathFor(`dossiers/${D}/documents/${DOC}/../x.pdf`, D, DOC)).toBe(false);
  });

  it("accepts only http(s) links without credentials", () => {
    expect(assertImportableUrl(" https://x.example/a.pdf ").hostname).toBe("x.example");
    for (const bad of ["ftp://x/a.pdf", "file:///etc/passwd", "javascript:alert(1)", "https://u:p@x.example/a.pdf", "nonsense"]) {
      expect(() => assertImportableUrl(bad)).toThrow(InvalidPdfError);
    }
  });
});
