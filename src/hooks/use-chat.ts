"use client";

import * as React from "react";
import { useToast } from "@/components/ui/toaster";
import type { AiMessage, ChatAttachment } from "@/lib/types";

export interface UIMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  attachments?: ChatAttachment[];
  isStreaming?: boolean;
  mode?: string;
  modeLabel?: string;
}

interface SendOptions {
  chatId?: string | null;
  language?: "en" | "bn";
}

interface ChatStreamResult {
  done: boolean;
  chatId?: string;
  mode?: string;
  modeLabel?: string;
  platform?: string | null;
  language?: string;
  needsFollowUp?: boolean;
  error?: string;
}

export function useChat() {
  const { toast } = useToast();
  const [messages, setMessages] = React.useState<UIMessage[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const abortRef = React.useRef<AbortController | null>(null);

  const stop = React.useCallback(() => {
    abortRef.current?.abort();
    setIsLoading(false);
    setMessages((prev) =>
      prev.map((m) => (m.isStreaming ? { ...m, isStreaming: false } : m))
    );
  }, []);

  const sendMessage = React.useCallback(
    async (content: string, attachments: ChatAttachment[], options: SendOptions) => {
      const userMsg: UIMessage = {
        id: crypto.randomUUID(),
        role: "user",
        content,
        attachments: attachments.length > 0 ? attachments : undefined,
      };
      setMessages((prev) => [...prev, userMsg]);
      setIsLoading(true);

      const assistantId = crypto.randomUUID();
      setMessages((prev) => [
        ...prev,
        {
          id: assistantId,
          role: "assistant",
          content: "",
          isStreaming: true,
        },
      ]);

      const history: AiMessage[] = messages.map((m) => ({
        role: m.role,
        content: m.content,
      }));
      history.push({ role: "user", content });

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chatId: options.chatId,
            language: options.language,
            messages: history,
            attachments,
          }),
          signal: controller.signal,
        });

        if (!res.ok) {
          let errMsg = "Failed to get a response.";
          try {
            const body = await res.json();
            errMsg = body.error ?? errMsg;
          } catch {
            // ignore
          }
          throw new Error(errMsg);
        }

        const reader = res.body?.getReader();
        if (!reader) throw new Error("Stream not supported");

        const decoder = new TextDecoder();
        let buffer = "";
        let final: ChatStreamResult | null = null;

        const applyDelta = (delta: string) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? { ...m, content: m.content + delta, isStreaming: true }
                : m
            )
          );
        };

        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            if (!line.trim()) continue;
            try {
              const data = JSON.parse(line) as ChatStreamResult & { delta?: string };
              if (data.delta !== undefined) {
                applyDelta(data.delta);
              }
              if (data.error) {
                final = data;
              } else if (data.done) {
                final = data;
              }
            } catch {
              // partial line, ignore
            }
          }
        }

        if (final?.error) {
          throw new Error(final.error);
        }

        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  isStreaming: false,
                  mode: final?.mode,
                  modeLabel: final?.modeLabel,
                }
              : m
          )
        );

        return final ?? { done: true };
      } catch (err) {
        if ((err as Error).name === "AbortError") {
          return { done: true };
        }
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, isStreaming: false }
              : m
          )
        );
        toast("Something went wrong", {
          description: (err as Error).message,
          variant: "error",
        });
        return { done: false, error: (err as Error).message };
      } finally {
        setIsLoading(false);
      }
    },
    [messages, toast]
  );

  const clearMessages = React.useCallback(() => {
    setMessages([]);
  }, []);

  const setInitialMessages = React.useCallback((msgs: UIMessage[]) => {
    setMessages(msgs);
  }, []);

  return { messages, isLoading, sendMessage, stop, clearMessages, setInitialMessages };
}
