import type { AiMessage } from "@/lib/types";

/** Base URL for the Google Generative Language (Gemini) REST API. */
export function getGeminiApiBase(): string {
  return (
    process.env.GEMINI_API_BASE ||
    "https://generativelanguage.googleapis.com/v1beta"
  );
}

/** Server-side error that carries a safe, user-friendly message. */
export class GeminiApiError extends Error {
  readonly status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "GeminiApiError";
    this.status = status;
  }
}

export function getGeminiModel(): string {
  return process.env.GEMINI_MODEL || "gemini-2.5-flash";
}

export function getVisionModel(): string {
  return process.env.GEMINI_VISION_MODEL || getGeminiModel();
}

function getApiKey(): string {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    throw new GeminiApiError(
      "Missing GEMINI_API_KEY. Add it to your environment variables."
    );
  }
  return key;
}

/** Map HTTP status codes to safe, user-friendly messages (never leaks internals). */
function userFacingMessage(status: number): string {
  switch (status) {
    case 400:
      return "The AI service rejected the request. Please try again or check your configuration.";
    case 401:
    case 403:
      return "The AI service could not authenticate. Please check your Gemini API key.";
    case 404:
      return "The AI model could not be found. Please check your model configuration.";
    case 429:
      return "The AI service is busy or out of quota. Please try again later.";
    default:
      return status >= 500
        ? "The AI service is temporarily unavailable. Please try again later."
        : "Something went wrong with the AI service. Please try again.";
  }
}

export type GeminiPart =
  | { text: string }
  | { inlineData: { mimeType: string; data: string } };

export interface GeminiContent {
  role: "user" | "model";
  parts: GeminiPart[];
}

/**
 * Convert our typed message history into Gemini `contents`.
 * Gemini requires alternating user/model roles, so consecutive same-role
 * messages are merged into a single content block.
 */
export function buildGeminiContents(messages: AiMessage[]): GeminiContent[] {
  const contents: GeminiContent[] = [];
  for (const m of messages) {
    const text = (m.content ?? "").trim();
    if (!text) continue;
    if (m.role === "system") continue;
    const role = m.role === "assistant" ? "model" : "user";
    const last = contents[contents.length - 1];
    if (last && last.role === role) {
      last.parts.push({ text });
    } else {
      contents.push({ role, parts: [{ text }] });
    }
  }
  if (contents.length === 0) {
    contents.push({ role: "user", parts: [{ text: "Hello." }] });
  }
  return contents;
}

export interface GenerateOptions {
  instructions?: string;
  contents: GeminiContent[];
  temperature?: number;
  responseMimeType?: "text/plain" | "application/json";
  model?: string;
}

function buildBody(opts: GenerateOptions): Record<string, unknown> {
  const body: Record<string, unknown> = {
    contents: opts.contents,
    generationConfig: {
      temperature: opts.temperature ?? 0.4,
      responseMimeType: opts.responseMimeType ?? "text/plain",
    },
  };
  if (opts.instructions && opts.instructions.trim()) {
    body.systemInstruction = { parts: [{ text: opts.instructions }] };
  }
  return body;
}

async function postGenerate(
  endpoint: string,
  body: Record<string, unknown>
): Promise<Response> {
  const key = getApiKey();
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": key,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new GeminiApiError(userFacingMessage(res.status), res.status);
  }
  return res;
}

function extractText(data: Record<string, unknown>): string {
  const candidate = (data as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> })
    ?.candidates?.[0];
  return (
    candidate?.content?.parts
      ?.map((p) => (typeof p.text === "string" ? p.text : ""))
      .join("") ?? ""
  );
}

/** Non-streaming generation (used for mode routing and JSON responses). */
export async function generateContent(opts: GenerateOptions): Promise<string> {
  const model = opts.model || getGeminiModel();
  const endpoint = `${getGeminiApiBase()}/models/${model}:generateContent`;
  const res = await postGenerate(endpoint, buildBody(opts));
  const data = (await res.json()) as Record<string, unknown>;
  const text = extractText(data);
  if (!text) {
    const blocked = (data as { promptFeedback?: { blockReason?: string } })
      ?.promptFeedback?.blockReason;
    if (blocked) {
      throw new GeminiApiError(
        `The AI service blocked this request (${blocked}). Please rephrase and try again.`
      );
    }
    throw new GeminiApiError(
      "The AI service returned an empty response. Please try again."
    );
  }
  return text;
}

/**
 * Streaming generation. Yields text chunks as they arrive by consuming the
 * Gemini SSE stream (`streamGenerateContent?alt=sse`).
 */
export async function* streamGenerateContent(
  opts: GenerateOptions
): AsyncGenerator<string> {
  const model = opts.model || getGeminiModel();
  const endpoint = `${getGeminiApiBase()}/models/${model}:streamGenerateContent?alt=sse`;
  const res = await postGenerate(endpoint, buildBody(opts));

  if (!res.body) {
    throw new GeminiApiError(
      "The AI service returned no stream. Please try again."
    );
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const payload = trimmed.slice(5).trim();
      if (!payload || payload === "[DONE]") continue;
      try {
        const data = JSON.parse(payload) as Record<string, unknown>;
        const part = (data as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> })
          ?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (typeof part === "string" && part.length > 0) {
          yield part;
        }
      } catch {
        // ignore malformed SSE frame
      }
    }
  }
}

/** Image understanding via Gemini inline data (base64 data URL). */
export async function visionAnalyze(opts: {
  prompt: string;
  base64DataUrl: string;
  temperature?: number;
}): Promise<string> {
  const match = opts.base64DataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) {
    throw new GeminiApiError("Unsupported image data format.");
  }
  const mimeType = match[1];
  const data = match[2];

  return generateContent({
    contents: [
      {
        role: "user",
        parts: [
          { text: opts.prompt },
          { inlineData: { mimeType, data } },
        ],
      },
    ],
    temperature: opts.temperature ?? 0,
    model: getVisionModel(),
  });
}
