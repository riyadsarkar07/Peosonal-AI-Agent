"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useChat, type UIMessage } from "@/hooks/use-chat";
import { ChatInput } from "./chat-input";
import { MessageBubble } from "./message-bubble";
import { SuggestedPrompts } from "./suggested-prompts";

interface ChatInterfaceProps {
  chatId?: string | null;
  initialMessages?: UIMessage[];
  language?: "en" | "bn";
}

export function ChatInterface({
  chatId,
  initialMessages,
  language,
}: ChatInterfaceProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { messages, isLoading, sendMessage, stop, setInitialMessages } = useChat();
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const isInitialized = React.useRef(false);

  React.useEffect(() => {
    if (!isInitialized.current) {
      if (initialMessages && initialMessages.length > 0) {
        setInitialMessages(initialMessages);
      }
      isInitialized.current = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: messages.some((m) => m.isStreaming) ? "auto" : "smooth",
    });
  }, [messages]);

  const handleSend = React.useCallback(
    async (content: string, attachments: UIMessage["attachments"]) => {
      const result = await sendMessage(content, attachments ?? [], {
        chatId,
        language,
      });
      queryClient.invalidateQueries({ queryKey: ["chats"] });
      if (result.chatId && !chatId) {
        router.replace(`/chat/${result.chatId}`);
      }
    },
    [sendMessage, chatId, language, router, queryClient]
  );

  const isEmpty = messages.length === 0;

  return (
    <div className="flex h-full flex-col">
      <div
        ref={scrollRef}
        className="scrollbar-thin flex-1 overflow-y-auto"
      >
        {isEmpty ? (
          <div className="flex h-full items-center justify-center pb-20">
            <SuggestedPrompts onSelect={(p) => handleSend(p, [])} />
          </div>
        ) : (
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6">
            {messages.map((m) => (
              <MessageBubble key={m.id} message={m} />
            ))}
          </div>
        )}
      </div>
      <ChatInput
        onSend={handleSend}
        isLoading={isLoading}
        onStop={stop}
        chatId={chatId}
      />
    </div>
  );
}
