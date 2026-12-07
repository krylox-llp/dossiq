import { degrees, PDFDocument, rgb, StandardFonts } from "pdf-lib";
import type { DemoCertificate, DemoCertificateRenderer } from "@/application/demo/ports";

const A4: [number, number] = [595.28, 841.89];
const MARGIN = 64;
const WATERMARK = "FICTIONAL – DEMO";

/** Renders a one-page certificate-style PDF, watermarked as fictional. */
export class PdfLibDemoCertificateRenderer implements DemoCertificateRenderer {
  async render(certificate: DemoCertificate): Promise<Uint8Array> {
    const pdf = await PDFDocument.create();
    pdf.setTitle(certificate.heading);
    pdf.setProducer("Drafty demo");
    const page = pdf.addPage(A4);
    const regular = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
    const [width, height] = A4;

    page.drawText(certificate.issuer, { x: MARGIN, y: height - MARGIN, size: 11, font: regular, color: rgb(0.35, 0.35, 0.4) });
    page.drawText(certificate.heading, { x: MARGIN, y: height - MARGIN - 40, size: 18, font: bold });
    page.drawLine({
      start: { x: MARGIN, y: height - MARGIN - 54 },
      end: { x: width - MARGIN, y: height - MARGIN - 54 },
      thickness: 1,
      color: rgb(0.8, 0.8, 0.85),
    });

    certificate.lines.forEach((line, index) => {
      page.drawText(line, { x: MARGIN, y: height - MARGIN - 90 - index * 22, size: 11, font: regular, maxWidth: width - 2 * MARGIN });
    });

    page.drawText(WATERMARK, {
      x: 110,
      y: 260,
      size: 56,
      font: bold,
      color: rgb(0.85, 0.2, 0.2),
      opacity: 0.18,
      rotate: degrees(40),
    });
    page.drawText("This document is fictional and was generated for a software demonstration.", {
      x: MARGIN,
      y: MARGIN,
      size: 8,
      font: regular,
      color: rgb(0.5, 0.5, 0.5),
    });

    return pdf.save();
  }
}
