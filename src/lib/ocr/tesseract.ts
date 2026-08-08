import { createWorker } from "tesseract.js";
import type { OcrResult } from "./vision";

const ALLOWED_LANGS = ["eng", "ben"] as const;

/**
 * OCR fallback using Tesseract.js in Node.js.
 * Downloads worker assets on first run; results are best-effort.
 */
export async function ocrWithTesseract(
  imageBuffer: Buffer
): Promise<OcrResult> {
  const worker = await createWorker(["eng", "ben"]);

  try {
    const { data } = await worker.recognize(imageBuffer);
    return {
      text: data.text,
      extracted: {},
      engine: "tesseract.js",
    };
  } finally {
    await worker.terminate();
  }
}

/**
 * Decide whether an image can be processed with Tesseract.
 * We prefer Gemini vision when an API key exists; Tesseract is the fallback.
 */
export function shouldUseVision(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

export { ALLOWED_LANGS };
