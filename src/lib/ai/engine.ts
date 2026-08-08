import { getModel, getOpenAI, buildInput } from "./openai";
import {
  buildSystemPrompt,
  buildModeSpecificInstruction,
  SAFETY_RULES,
} from "./prompts";
import { detectMode } from "./mode-router";
import type {
  AiMessage,
  ChatAttachment,
  ChatMode,
  ExtractedCaseInfo,
} from "@/lib/types";

export interface GenerationResult {
  content: string;
  mode: ChatMode;
  platform: string | null;
  language: "en" | "bn";
  extracted: ExtractedCaseInfo;
  needsFollowUp: boolean;
  followUpQuestions: string[];
}

interface GenerateOptions {
  messages: AiMessage[];
  attachments?: ChatAttachment[];
  language?: "en" | "bn";
  history?: AiMessage[];
}

function buildAttachmentContext(attachments: ChatAttachment[]): string {
  if (!attachments || attachments.length === 0) return "";

  const blocks = attachments
    .map((a, i) => {
      const lines = [
        `--- Attachment ${i + 1}: ${a.name} (${a.type}) ---`,
      ];
      if (a.extractedText?.trim()) {
        lines.push(a.extractedText.trim());
      }
      if (a.extractedData && Object.keys(a.extractedData).length > 0) {
        lines.push(
          `Structured facts: ${JSON.stringify(a.extractedData)}`
        );
      }
      return lines.join("\n");
    })
    .join("\n\n");

  return blocks ? `\n\n## Uploaded file contents\n${blocks}` : "";
}

/**
 * Core generation flow:
 * 1. Detect mode + missing facts via the smart router.
 * 2. If follow-up questions are needed, ask only those.
 * 3. Otherwise generate the document/reply/guide.
 */
export async function generate(options: GenerateOptions): Promise<GenerationResult> {
  const client = getOpenAI();
  const language = options.language ?? "en";
  const attachmentText = buildAttachmentContext(options.attachments ?? []);

  const lastUserContent =
    [...options.messages].reverse().find((m) => m.role === "user")?.content ?? "";
  const routerInput: AiMessage[] = options.messages;
  const decision = await detectMode(routerInput, attachmentText || undefined);

  const resolvedLanguage = decision.detectedLanguage || language;
  const systemPrompt = buildSystemPrompt(
    decision.mode,
    resolvedLanguage,
    decision.extracted
  );
  const modeInstruction = buildModeSpecificInstruction(decision.mode);

  let finalMessages = buildInput(options.messages);
  if (attachmentText) {
    finalMessages = buildInput([
      ...options.messages,
      { role: "user", content: attachmentText },
    ]);
  }

  const instructions = [
    systemPrompt,
    `## Current task\n${modeInstruction}`,
    SAFETY_RULES,
  ].join("\n\n");

  if (decision.needsFollowUp) {
    const questions = decision.followUpQuestions;
    const questionText =
      questions.length > 0
        ? questions.map((q, i) => `${i + 1}. ${q}`).join("\n")
        : "Please provide the missing details listed above.";

    return {
      content:
        `I'd like to help you with that, but I need a few more details first to make sure everything is accurate.\n\n${questionText}\n\n` +
        (resolvedLanguage === "bn"
          ? `আপনি প্রশ্নগুলো ইংরেজিতে বা বাংলায় উত্তর দিতে পারেন।`
          : `You can reply in English or Bangla.`),
      mode: decision.mode,
      platform: decision.platform,
      language: resolvedLanguage,
      extracted: decision.extracted,
      needsFollowUp: true,
      followUpQuestions: questions,
    };
  }

  const lastUser = [...options.messages].reverse().find((m) => m.role === "user");
  const promptText = [
    lastUser?.content ?? lastUserContent,
    lastUser ? `\n\nMode: ${decision.mode}` : "",
    decision.platform ? `\nDetected platform: ${decision.platform}` : "",
  ].join("");

  const input = [
    {
      role: "user" as const,
      content: [
        { type: "input_text" as const, text: promptText },
      ],
    },
  ];

  const response = await client.responses.create({
    model: getModel(),
    instructions,
    input,
    temperature: 0.4,
  });

  return {
    content: response.output_text,
    mode: decision.mode,
    platform: decision.platform,
    language: resolvedLanguage,
    extracted: decision.extracted,
    needsFollowUp: false,
    followUpQuestions: [],
  };
}

export interface StreamEvent {
  type: "delta" | "meta";
  delta?: string;
  meta?: GenerationResult;
}

/**
 * Streaming variant. Yields "delta" events with text chunks and a final
 * "meta" event carrying the full generation result.
 */
export async function* generateStream(
  options: GenerateOptions
): AsyncGenerator<StreamEvent, void, unknown> {
  const client = getOpenAI();
  const language = options.language ?? "en";
  const attachmentText = buildAttachmentContext(options.attachments ?? []);

  const decision = await detectMode(options.messages, attachmentText || undefined);
  const resolvedLanguage = decision.detectedLanguage || language;
  const systemPrompt = buildSystemPrompt(
    decision.mode,
    resolvedLanguage,
    decision.extracted
  );
  const modeInstruction = buildModeSpecificInstruction(decision.mode);

  const instructions = [
    systemPrompt,
    `## Current task\n${modeInstruction}`,
    SAFETY_RULES,
  ].join("\n\n");

  if (decision.needsFollowUp) {
    const questions = decision.followUpQuestions;
    const questionText =
      questions.length > 0
        ? questions.map((q, i) => `${i + 1}. ${q}`).join("\n")
        : "Please provide the missing details listed above.";
    const content = `I'd like to help you with that, but I need a few more details first.\n\n${questionText}\n\n` +
      (resolvedLanguage === "bn"
        ? `আপনি প্রশ্নগুলো ইংরেজিতে বা বাংলায় উত্তর দিতে পারেন।`
        : `You can reply in English or Bangla.`);
    yield { type: "delta", delta: content };
    yield {
      type: "meta",
      meta: {
        content,
        mode: decision.mode,
        platform: decision.platform,
        language: resolvedLanguage,
        extracted: decision.extracted,
        needsFollowUp: true,
        followUpQuestions: questions,
      },
    };
    return;
  }

  const lastUser = [...options.messages].reverse().find((m) => m.role === "user");
  const promptText = [
    lastUser?.content ?? "",
    `\n\nMode: ${decision.mode}`,
    decision.platform ? `\nDetected platform: ${decision.platform}` : "",
  ].join("");

  const input = [
    {
      role: "user" as const,
      content: [
        { type: "input_text" as const, text: promptText },
      ],
    },
  ];

  const stream = await client.responses.create({
    model: getModel(),
    instructions,
    input,
    temperature: 0.4,
    stream: true,
  });

  let content = "";
  for await (const event of stream) {
    if (event.type === "response.output_text.delta") {
      const delta = (event as { delta?: string }).delta ?? "";
      content += delta;
      yield { type: "delta", delta };
    }
  }

  yield {
    type: "meta",
    meta: {
      content,
      mode: decision.mode,
      platform: decision.platform,
      language: resolvedLanguage,
      extracted: decision.extracted,
      needsFollowUp: false,
      followUpQuestions: [],
    },
  };
}
