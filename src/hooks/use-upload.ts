"use client";

import * as React from "react";
import { useToast } from "@/components/ui/toaster";
import type { ChatAttachment } from "@/lib/types";
import { SUPPORTED_UPLOAD_TYPES, MAX_UPLOAD_SIZE } from "@/lib/constants";

interface UploadState {
  uploading: boolean;
  progress: number;
  files: ChatAttachment[];
}

export function useUpload(chatId?: string | null) {
  const { toast } = useToast();
  const [state, setState] = React.useState<UploadState>({
    uploading: false,
    progress: 0,
    files: [],
  });

  const uploadFile = React.useCallback(
    async (file: File): Promise<ChatAttachment | null> => {
      if (!SUPPORTED_UPLOAD_TYPES.includes(file.type)) {
        toast("Unsupported file type", {
          description: "Please upload PNG, JPG, JPEG, WEBP or PDF.",
          variant: "error",
        });
        return null;
      }
      if (file.size > MAX_UPLOAD_SIZE) {
        toast("File too large", {
          description: "Maximum size is 10MB.",
          variant: "error",
        });
        return null;
      }

      setState((prev) => ({ ...prev, uploading: true, progress: 10 }));

      const form = new FormData();
      form.append("file", file);
      if (chatId) form.append("chatId", chatId);

      try {
        const res = await fetch("/api/upload", {
          method: "POST",
          body: form,
        });
        if (!res.ok) {
          let msg = "Upload failed.";
          try {
            const body = await res.json();
            msg = body.error ?? msg;
          } catch {
            // ignore
          }
          throw new Error(msg);
        }
        const data = (await res.json()) as {
          upload: {
            id: string;
            public_url: string | null;
            file_name: string;
            file_type: string;
            file_size: number;
            extracted_text: string | null;
            extracted_data: Record<string, unknown>;
          };
          extractedText: string;
          extractedData: Record<string, unknown>;
        };

        const attachment: ChatAttachment = {
          id: data.upload.id,
          name: data.upload.file_name,
          type: data.upload.file_type,
          size: data.upload.file_size,
          url: data.upload.public_url ?? undefined,
          extractedText: data.extractedText || undefined,
          extractedData: data.extractedData || undefined,
        };

        setState((prev) => ({
          uploading: false,
          progress: 100,
          files: [...prev.files, attachment],
        }));

        return attachment;
      } catch (err) {
        setState((prev) => ({ ...prev, uploading: false, progress: 0 }));
        toast("Upload failed", {
          description: (err as Error).message,
          variant: "error",
        });
        return null;
      }
    },
    [chatId, toast]
  );

  const uploadFiles = React.useCallback(
    async (files: FileList | File[]) => {
      const results: ChatAttachment[] = [];
      for (const file of Array.from(files)) {
        const result = await uploadFile(file);
        if (result) results.push(result);
      }
      return results;
    },
    [uploadFile]
  );

  const removeFile = React.useCallback((index: number) => {
    setState((prev) => ({
      ...prev,
      files: prev.files.filter((_, i) => i !== index),
    }));
  }, []);

  const clearFiles = React.useCallback(() => {
    setState((prev) => ({ ...prev, files: [] }));
  }, []);

  return { ...state, uploadFiles, uploadFile, removeFile, clearFiles };
}
