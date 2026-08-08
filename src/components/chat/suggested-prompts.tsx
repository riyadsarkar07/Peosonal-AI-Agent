"use client";

import { Sparkles } from "lucide-react";
import { SUGGESTED_PROMPTS } from "@/lib/constants";

interface SuggestedPromptsProps {
  onSelect: (prompt: string) => void;
}

export function SuggestedPrompts({ onSelect }: SuggestedPromptsProps) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-4 px-4">
      <div className="flex flex-col items-center gap-2 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/15 text-primary">
          <Sparkles className="h-6 w-6" />
        </div>
        <h2 className="text-xl font-semibold">How can I help you today?</h2>
        <p className="text-sm text-muted-foreground">
          Ask about disabled accounts, hacked accounts, policy issues, appeals,
          and more. I support English and Bangla.
        </p>
      </div>

      <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
        {SUGGESTED_PROMPTS.map((p) => (
          <button
            key={p.label}
            onClick={() => onSelect(p.prompt)}
            className="group rounded-xl border border-border bg-card p-3 text-left text-sm transition-colors hover:border-primary/50 hover:bg-accent"
          >
            <span className="font-medium text-foreground">{p.label}</span>
            <span className="mt-0.5 block truncate text-xs text-muted-foreground">
              {p.prompt}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
