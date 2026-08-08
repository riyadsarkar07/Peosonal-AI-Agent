import type { Metadata } from "next";
import { ChatInterface } from "@/components/chat/chat-interface";

export const metadata: Metadata = {
  title: "Chat",
};

export default function NewChatPage() {
  return <ChatInterface chatId={null} />;
}
