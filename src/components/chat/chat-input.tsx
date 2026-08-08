"use client";

import * as React from "react";
import { Square, SendHorizonal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FileUpload } from "./file-upload";
import { useUpload } from "@/hooks/use-upload";
import type { ChatAttachment } from "@/lib/types";

interface ChatInputProps {
  onSend: (content: string, attachments: ChatAttachment[]) => void;
  isLoading: boolean;
  onStop: () => void;
  chatId?: string | null;
}

export function ChatInput({ onSend, isLoading, onStop, chatId }: ChatInputProps) {
  const [value, setValue] = React.useState("");
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const upload = useUpload(chatId);

  const autoResize = React.useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, []);

  React.useEffect(autoResize, [value, autoResize]);

  const handleSend = React.useCallback(async () => {
    const content = value.trim();
    if (!content || isLoading) return;
    onSend(content, upload.files);
    setValue("");
    upload.clearFiles();
    textareaRef.current?.focus();
  }, [value, isLoading, onSend, upload]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-4">
      <div className="rounded-2xl border border-border bg-card shadow-sm">
        <div className="px-3 pt-2">
          <FileUpload
            files={upload.files}
            uploading={upload.uploading}
            onSelect={(list) => {
              upload.uploadFiles(list);
            }}
            onRemove={upload.removeFile}
            inputRef={fileInputRef}
          />
        </div>
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          placeholder="Ask about a disabled account, hack recovery, appeal, Additional Information, or an email reply..."
          className="max-h-[200px] w-full resize-none bg-transparent px-4 py-2 text-sm outline-none placeholder:text-muted-foreground"
        />
        <div className="flex items-center justify-end gap-2 p-2">
          {isLoading ? (
            <Button
              size="icon"
              className="h-9 w-9 rounded-full"
              onClick={onStop}
              aria-label="Stop generating"
            >
              <Square className="h-4 w-4 fill-current" />
            </Button>
          ) : (
            <Button
              size="icon"
              className="h-9 w-9 rounded-full"
              onClick={handleSend}
              disabled={!value.trim()}
              aria-label="Send message"
            >
              <SendHorizonal className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
      <p className="mt-2 text-center text-[11px] text-muted-foreground">
        Recovery AI only assists with official recovery processes. It never
        helps with hacking, bypassing security, or creating fake documents.
      </p>
    </div>
  );
}
