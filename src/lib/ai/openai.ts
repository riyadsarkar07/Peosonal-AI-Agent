/**
 * @deprecated Legacy OpenAI client module.
 *
 * AI generation now runs on the Google Gemini API via `./gemini`.
 * This shim keeps the old import path resolvable for any leftover code.
 * Prefer importing from `./gemini` directly.
 */
export {
  getGeminiModel as getModel,
  getVisionModel,
  generateContent,
  streamGenerateContent,
  GeminiApiError,
} from "./gemini";
