import { visionAnalyze } from "@/lib/ai/gemini";
import type { ExtractedCaseInfo } from "@/lib/types";

export interface OcrResult {
  text: string;
  extracted: ExtractedCaseInfo;
  engine: string;
}

const VISION_PROMPT = `You are an OCR assistant for an account recovery tool.
1. Transcribe ALL visible text from this image verbatim, preserving layout order.
2. Extract structured case facts. NEVER invent any value that is not visible in the image.

Return JSON only (no markdown fences) with this shape:
{
  "transcript": "<full verbatim text>",
  "extracted": {
    "platform": null, "error": null, "notice": null, "report_number": null,
    "case_id": null, "reference_number": null, "email": null, "reason": null,
    "required_action": null, "account_name": null, "account_type": null, "issued_at": null
  }
}`;

/**
 * OCR via the Gemini vision-capable model (inline image data).
 */
export async function ocrWithVision(
  base64DataUrl: string
): Promise<OcrResult> {
  const text = await visionAnalyze({
    prompt: VISION_PROMPT,
    base64DataUrl,
    temperature: 0,
  });

  const json = text.match(/\{[\s\S]*\}/);
  if (!json) {
    return { text, extracted: {}, engine: "gemini-vision" };
  }

  try {
    const parsed = JSON.parse(json[0]);
    const transcript: string = parsed.transcript ?? text;
    const extracted: ExtractedCaseInfo = parsed.extracted ?? {};
    return { text: transcript, extracted, engine: "gemini-vision" };
  } catch {
    return { text, extracted: {}, engine: "gemini-vision" };
  }
}
