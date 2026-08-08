import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ChatInterface } from "@/components/chat/chat-interface";
import type { Message } from "@/lib/types";
import type { UIMessage } from "@/hooks/use-chat";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Chat",
};

export default async function ChatDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    notFound();
  }

  const { data: chat } = await supabase
    .from("chats")
    .select("*")
    .eq("id", params.id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!chat) {
    notFound();
  }

  const { data: messages } = await supabase
    .from("messages")
    .select("*")
    .eq("chat_id", params.id)
    .order("created_at", { ascending: true });

  const initialMessages: UIMessage[] = (messages as Message[] | null)?.map(
    (m) => ({
      id: m.id,
      role: m.role === "user" ? "user" : "assistant",
      content: m.content,
      mode: m.mode ?? undefined,
      modeLabel: m.mode
        ? m.mode.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
        : undefined,
      attachments: undefined,
    })
  ) ?? [];

  return (
    <ChatInterface
      chatId={chat.id}
      initialMessages={initialMessages}
    />
  );
}
