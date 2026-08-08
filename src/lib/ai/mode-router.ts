import { getModel, getOpenAI } from "./openai";
import { ROUTER_SYSTEM_PROMPT, ROUTER_RESPONSE_FORMAT } from "./prompts";
import type { AiMessage, ExtractedCaseInfo, ModeDecision } from "@/lib/types";
import { detectLanguage } from "@/lib/utils";

function safeExtract(raw: string): Partial<ModeDecision> {
  try {
    const json = JSON.parse(raw);
    return json as Partial<ModeDecision>;
  } catch {
    const match = raw.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return JSON.parse(match[0]) as Partial<ModeDecision>;
      } catch {
        return {};
      }
    }
    return {};
  }
}

function normalizeMode(mode?: string): ModeDecision["mode"] {
  switch (mode) {
    case "recovery_guide":
    case "appeal":
    case "additional_info":
    case "email_reply":
    case "customer_message":
    case "follow_up":
      return mode;
    default:
      return "chat";
  }
}

export async function detectMode(
  messages: AiMessage[],
  attachmentText?: string
): Promise<ModeDecision> {
  const client = getOpenAI();

  const userContent = messages
    .filter((m) => m.role === "user")
    .map((m) => m.content)
    .join("\n\n");

  const attachmentBlock = attachmentText
    ? `\n\n[Extracted text from uploaded file(s)]:\n${attachmentText}`
    : "";

  const response = await client.responses.create({
    model: getModel(),
    instructions: ROUTER_SYSTEM_PROMPT,
    input: [
      {
        role: "user",
        content: [
          {
            type: "input_text",
            text: `Conversation:\n${userContent}${attachmentBlock}\n\n${ROUTER_RESPONSE_FORMAT}`,
          },
        ],
      },
    ],
    temperature: 0,
  });

  const parsed = safeExtract(response.output_text);
  const extracted = (parsed.extracted || {}) as ExtractedCaseInfo;
  const fallbackLang = detectLanguage(userContent);

  return {
    mode: normalizeMode(parsed.mode),
    platform: parsed.platform || extracted.platform || null,
    needsFollowUp: Boolean(parsed.needsFollowUp),
    followUpQuestions: Array.isArray(parsed.followUpQuestions)
      ? parsed.followUpQuestions.filter((q): q is string => typeof q === "string").slice(0, 5)
      : [],
    reason: typeof parsed.reason === "string" ? parsed.reason : "",
    detectedLanguage:
      parsed.detectedLanguage === "bn" ? "bn" : parsed.detectedLanguage === "en" ? "en" : fallbackLang,
    extracted,
  };
}
