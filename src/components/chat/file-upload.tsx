"use client";

import * as React from "react";
import { FileText, Image as ImageIcon, Loader2, Paperclip, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ChatAttachment } from "@/lib/types";

interface FileUploadProps {
  files: ChatAttachment[];
  uploading: boolean;
  onSelect: (files: FileList) => void;
  onRemove: (index: number) => void;
  inputRef: React.RefObject<HTMLInputElement>;
}

export function FileUpload({
  files,
  uploading,
  onSelect,
  onRemove,
  inputRef,
}: FileUploadProps) {
  const trigger = () => inputRef.current?.click();

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/jpg,image/webp,application/pdf"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onSelect(e.target.files);
          }
          e.target.value = "";
        }}
      />

      {files.length > 0 && (
        <div className="mb-2 flex flex-wrap items-center gap-2">
          {files.map((f, i) => (
            <div
              key={`${f.name}-${i}`}
              className="group flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-2 py-1 text-xs"
            >
              {f.type.startsWith("image/") ? (
                <ImageIcon className="h-3.5 w-3.5 text-muted-foreground" />
              ) : (
                <FileText className="h-3.5 w-3.5 text-muted-foreground" />
              )}
              <span className="max-w-[140px] truncate">{f.name}</span>
              <button
                onClick={() => onRemove(i)}
                className="rounded p-0.5 text-muted-foreground hover:text-foreground"
                aria-label={`Remove ${f.name}`}
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
          {uploading && (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Loader2 className="h-3 w-3 animate-spin" />
              Scanning file...
            </span>
          )}
        </div>
      )}

      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-9 w-9 shrink-0 rounded-full text-muted-foreground hover:text-foreground"
        onClick={trigger}
        disabled={uploading}
        aria-label="Attach files"
      >
        <Paperclip className="h-4 w-4" />
      </Button>
    </>
  );
}
