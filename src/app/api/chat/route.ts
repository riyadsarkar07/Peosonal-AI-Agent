import { NextResponse } from "next/server";
import OpenAI from "openai";
import { createClient } from "@/lib/supabase/server";
import { chatRequestSchema } from "@/lib/validations";
import { generateStream, type GenerationResult } from "@/lib/ai/engine";
import { getModel } from "@/lib/ai/openai";
import { MODE_LABELS } from "@/lib/constants";
import type { ChatAttachment } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

function error(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

/** Map AI-provider errors to safe, user-friendly messages. Never leaks internals. */
function describeAiError(err: unknown): string {
  if (err instanceof OpenAI.APIError) {
    if (err.status === 429) {
      return "The AI service is busy or out of quota. Please try again later.";
    }
    if (err.status === 401 || err.status === 403) {
      return "The AI service could not authenticate. Please check your configuration.";
    }
  }
  return "Something went wrong while generating the response. Please try again.";
}

export async function POST(req: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return error("Unauthorized. Please sign in.", 401);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return error("Invalid JSON body", 400);
  }

  const parsed = chatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return error(parsed.error.errors[0]?.message ?? "Invalid request", 422);
  }

  const { chatId, messages, attachments, language } = parsed.data;

  const userMessage = [...messages].reverse().find((m) => m.role === "user");
  if (!userMessage || !userMessage.content.trim()) {
    return error("Message content is required", 422);
  }

  // Resolve chat: use existing or create a new one.
  let activeChatId = chatId ?? null;
  if (activeChatId) {
    const { data: chat, error: chatErr } = await supabase
      .from("chats")
      .select("id")
      .eq("id", activeChatId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (chatErr || !chat) {
      return error("Chat not found", 404);
    }
  } else {
    const title = userMessage.content.slice(0, 60).replace(/\s+/g, " ");
    const { data: newChat, error: createErr } = await supabase
      .from("chats")
      .insert({
        user_id: user.id,
        title,
        mode: "chat",
      })
      .select("id")
      .single();
    if (createErr || !newChat) {
      return error("Failed to create chat", 500);
    }
    activeChatId = newChat.id;
  }

  // Persist the user message.
  const { error: msgErr } = await supabase.from("messages").insert({
    chat_id: activeChatId,
    user_id: user.id,
    role: "user",
    content: userMessage.content,
    metadata: {
      attachments: attachments?.map((a) => ({
        name: a.name,
        type: a.type,
        size: a.size,
        url: a.url,
        extractedText: a.extractedText,
      })) ?? [],
    },
  });
  if (msgErr) {
    return error("Failed to save message", 500);
  }

  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();

      const send = (data: unknown) => {
        controller.enqueue(encoder.encode(JSON.stringify(data) + "\n"));
      };

      try {
        const history = messages.map((m) => ({
          role: m.role as "system" | "user" | "assistant",
          content: m.content,
        }));

        const gen = generateStream({
          messages: history,
          attachments: attachments as ChatAttachment[] | undefined,
          language,
        });

        let result: GenerationResult | null = null;
        for await (const event of gen) {
          if (event.type === "delta") {
            send({ delta: event.delta });
          } else if (event.type === "meta" && event.meta) {
            result = event.meta;
          }
        }

        if (!result) {
          throw new Error("Generation produced no result");
        }

        // Persist assistant message.
        await supabase.from("messages").insert({
          chat_id: activeChatId,
          user_id: user.id,
          role: "assistant",
          content: result.content,
          mode: result.mode,
          platform: result.platform,
          metadata: {
            model: getModel(),
            language: result.language,
            needsFollowUp: result.needsFollowUp,
            extracted: result.extracted,
          },
        });

        // Update chat title/mode/platform.
        await supabase
          .from("chats")
          .update({
            mode: result.mode,
            platform: result.platform,
          })
          .eq("id", activeChatId)
          .eq("user_id", user.id);

        // Persist generated outputs for document modes.
        if (result.mode === "appeal") {
          await supabase.from("generated_appeals").insert({
            user_id: user.id,
            chat_id: activeChatId,
            platform: result.platform ?? "unknown",
            case_id: result.extracted.case_id ?? null,
            reference_number:
              result.extracted.reference_number ?? result.extracted.report_number ?? null,
            body: result.content,
            language: result.language,
          });
        } else if (result.mode === "additional_info") {
          await supabase.from("generated_additional_info").insert({
            user_id: user.id,
            chat_id: activeChatId,
            platform: result.platform ?? "unknown",
            case_id: result.extracted.case_id ?? null,
            reference_number:
              result.extracted.reference_number ?? result.extracted.report_number ?? null,
            body: result.content,
            language: result.language,
          });
        } else if (result.mode === "email_reply") {
          await supabase.from("generated_email_replies").insert({
            user_id: user.id,
            chat_id: activeChatId,
            platform: result.platform,
            body: result.content,
            language: result.language,
          });
        } else if (result.mode === "customer_message") {
          await supabase.from("generated_customer_replies").insert({
            user_id: user.id,
            chat_id: activeChatId,
            body: result.content,
            language: result.language,
          });
        }

        send({
          done: true,
          chatId: activeChatId,
          mode: result.mode,
          modeLabel: MODE_LABELS[result.mode] ?? result.mode,
          platform: result.platform,
          language: result.language,
          needsFollowUp: result.needsFollowUp,
        });
      } catch (err) {
        console.error("Chat stream error:", err);
        send({ error: describeAiError(err) });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
