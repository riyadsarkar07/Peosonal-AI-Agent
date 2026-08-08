import { getModel, getOpenAI } from "@/lib/ai/openai";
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
 * OCR via the OpenAI vision-capable Responses API.
 */
export async function ocrWithVision(
  base64DataUrl: string
): Promise<OcrResult> {
  const client = getOpenAI();
  const model = process.env.OPENAI_VISION_MODEL || process.env.OPENAI_MODEL || "gpt-4o-mini";

  const response = await client.responses.create({
    model,
    instructions: "You are a precise OCR engine.",
    input: [
      {
        role: "user",
        content: [
          { type: "input_text", text: VISION_PROMPT },
          {
            type: "input_image",
            image_url: base64DataUrl,
            detail: "high",
          },
        ],
      },
    ],
    temperature: 0,
  });

  let text = response.output_text;
  const json = text.match(/\{[\s\S]*\}/);
  if (!json) {
    return { text, extracted: {}, engine: "openai-vision" };
  }

  try {
    const parsed = JSON.parse(json[0]);
    const transcript: string = parsed.transcript ?? text;
    const extracted: ExtractedCaseInfo = parsed.extracted ?? {};
    return { text: transcript, extracted, engine: "openai-vision" };
  } catch {
    return { text, extracted: {}, engine: "openai-vision" };
  }
}
