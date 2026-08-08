import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import path from "path";
import fs from "fs";
import type { ExtractedCaseInfo } from "@/lib/types";
import { ocrWithVision, type OcrResult } from "./vision";
import { ocrWithTesseract, shouldUseVision } from "./tesseract";

export type { OcrResult };

const IMAGE_MIME = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
]);

function resolveStandardFontDataUrl(): string | undefined {
  try {
    const candidates = [
      path.join(process.cwd(), "node_modules/pdfjs-dist/standard_fonts"),
      path.join(process.cwd(), ".next/server/chunks/node_modules/pdfjs-dist/standard_fonts"),
    ];
    for (const candidate of candidates) {
      if (fs.existsSync(candidate)) {
        return `file://${candidate}/`;
      }
    }
  } catch {
    // fonts are optional for text extraction
  }
  return undefined;
}

function toBase64DataUrl(buffer: Buffer, mime: string): string {
  return `data:${mime};base64,${buffer.toString("base64")}`;
}

/**
 * Extract text from a PDF using pdfjs-dist (server-side).
 */
export async function extractPdfText(buffer: Buffer): Promise<string> {
  try {
    const doc = await getDocument({
      data: new Uint8Array(buffer),
      isEvalSupported: false,
      useSystemFonts: true,
      standardFontDataUrl: resolveStandardFontDataUrl(),
    }).promise;

    const pages: string[] = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      const pageText = content.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ");
      pages.push(pageText);
    }
    await doc.destroy();

    return pages.join("\n\n").trim();
  } catch (error) {
    throw new Error(
      `Could not read PDF: ${error instanceof Error ? error.message : "unknown error"}`
    );
  }
}

/**
 * Full OCR pipeline for a single upload.
 * - PDFs: text extracted via pdfjs-dist.
 * - Images: Gemini vision first; Tesseract.js as fallback.
 * Returns normalized text + structured facts + engine name.
 */
export async function runOcr(
  buffer: Buffer,
  fileType: string
): Promise<OcrResult> {
  const mime = fileType.toLowerCase();

  if (mime === "application/pdf") {
    const text = await extractPdfText(buffer);
    return {
      text,
      extracted: {
        notice: text ? undefined : "No extractable text found in PDF",
      } as ExtractedCaseInfo,
      engine: "pdfjs-dist",
    };
  }

  if (!IMAGE_MIME.has(mime)) {
    throw new Error(`Unsupported file type for OCR: ${fileType}`);
  }

  if (shouldUseVision()) {
    try {
      const dataUrl = toBase64DataUrl(buffer, mime);
      return await ocrWithVision(dataUrl);
    } catch (error) {
      console.error("Vision OCR failed, falling back to Tesseract:", error);
    }
  }

  const result = await ocrWithTesseract(buffer);
  return result;
}
