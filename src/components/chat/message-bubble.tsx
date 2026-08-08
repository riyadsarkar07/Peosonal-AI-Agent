"use client";

import * as React from "react";
import { Copy, FileText, Image as ImageIcon, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Markdown } from "@/components/markdown";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toaster";
import type { UIMessage } from "@/hooks/use-chat";

function AttachmentPreview({ attachment }: { attachment: NonNullable<UIMessage["attachments"]>[number] }) {
  const isImage = attachment.type.startsWith("image/");
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {attachment.url && isImage ? (
        <div className="relative h-20 w-20 overflow-hidden rounded-lg border border-border">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={attachment.url}
            alt={attachment.name}
            className="h-full w-full object-cover"
          />
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2 text-xs">
          {isImage ? <ImageIcon className="h-4 w-4 text-muted-foreground" /> : <FileText className="h-4 w-4 text-muted-foreground" />}
          <span className="max-w-[200px] truncate text-muted-foreground">{attachment.name}</span>
        </div>
      )}
    </div>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = React.useState(false);
  const { toast } = useToast();

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast("Could not copy", { variant: "error" });
    }
  };

  return (
    <button
      onClick={copy}
      className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
      aria-label="Copy message"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

export function MessageBubble({
  message,
  showAvatar = true,
}: {
  message: UIMessage;
  showAvatar?: boolean;
}) {
  const isUser = message.role === "user";

  return (
    <div className={cn("flex w-full gap-3", isUser ? "justify-end" : "justify-start")}>
      {!isUser && showAvatar && (
        <Avatar className="mt-1 h-8 w-8">
          <AvatarImage src="/logo.svg" alt="Recovery AI" />
          <AvatarFallback className="bg-primary/15 text-primary">AI</AvatarFallback>
        </Avatar>
      )}
      <div className={cn("flex max-w-[85%] flex-col gap-1 sm:max-w-[75%]", isUser && "items-end")}>
        <div
          className={cn(
            "rounded-2xl px-4 py-3 text-sm",
            isUser
              ? "bg-primary text-primary-foreground"
              : "border border-border bg-card"
          )}
        >
          {!isUser && message.isStreaming && message.content.length === 0 ? (
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 animate-bounce rounded-full bg-current [animation-delay:-0.3s]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-current [animation-delay:-0.15s]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-current" />
            </span>
          ) : (
            <Markdown content={message.content} className={isUser ? "" : ""} />
          )}
        </div>

        {message.attachments && message.attachments.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {message.attachments.map((a, i) => (
              <AttachmentPreview key={`${a.name}-${i}`} attachment={a} />
            ))}
          </div>
        )}

        <div className="flex items-center gap-2 px-1">
          {!isUser && message.content.length > 0 && (
            <>
              {message.modeLabel && (
                <Badge variant="secondary" className="text-[10px]">
                  {message.modeLabel}
                </Badge>
              )}
              <CopyButton text={message.content} />
            </>
          )}
        </div>
      </div>
      {isUser && showAvatar && (
        <Avatar className="mt-1 h-8 w-8">
          <AvatarFallback className="bg-primary text-primary-foreground">
            You
          </AvatarFallback>
        </Avatar>
      )}
    </div>
  );
}
