"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { FileText, Inbox } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Markdown } from "@/components/markdown";
import { formatRelativeTime } from "@/lib/utils";
import { CopyButton } from "./copy-button";

type Kind =
  | "appeals"
  | "additional_info"
  | "email_replies"
  | "customer_replies";

const KIND_TABS: Array<{ value: Kind; label: string }> = [
  { value: "appeals", label: "Appeals" },
  { value: "additional_info", label: "Additional Info" },
  { value: "email_replies", label: "Email Replies" },
  { value: "customer_replies", label: "Customer Messages" },
];

const KIND_TITLE: Record<Kind, string> = {
  appeals: "Appeal",
  additional_info: "Additional Information",
  email_replies: "Email reply",
  customer_replies: "Customer message",
};

export function HistoryView() {
  const [tab, setTab] = React.useState<Kind>("appeals");

  const { data, isLoading, error } = useQuery<Record<Kind, Array<Record<string, unknown>>>>({
    queryKey: ["generated", tab],
    queryFn: async () => {
      const res = await fetch(`/api/generated?kind=${tab}&limit=50`);
      if (!res.ok) throw new Error("Failed to load documents");
      return res.json();
    },
  });

  const items = data?.[tab] ?? [];

  return (
    <div className="scrollbar-thin h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-3xl px-4 py-6">
        <h1 className="mb-4 text-2xl font-semibold">Generated documents</h1>
        <p className="mb-6 text-sm text-muted-foreground">
          Everything Recovery AI generated for you — appeals, Additional
          Information, email replies and customer messages.
        </p>

        <Tabs value={tab} onValueChange={(v) => setTab(v as Kind)}>
          <TabsList className="w-full flex-wrap justify-start sm:w-auto">
            {KIND_TABS.map((t) => (
              <TabsTrigger key={t.value} value={t.value}>
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value={tab} className="mt-4">
            {isLoading ? (
              <div className="flex flex-col gap-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-40 w-full rounded-xl" />
                ))}
              </div>
            ) : error ? (
              <p className="py-8 text-center text-sm text-destructive">
                Failed to load documents. Please try again.
              </p>
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-16 text-center">
                <Inbox className="h-8 w-8 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  No {KIND_TITLE[tab].toLowerCase()} documents yet.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {items.map((item) => {
                  const id = String(item.id);
                  const body = String(item.body ?? "");
                  const platform = item.platform ? String(item.platform) : null;
                  const createdAt = String(item.created_at ?? "");
                  return (
                    <div
                      key={id}
                      className="rounded-xl border border-border bg-card p-4"
                    >
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-primary" />
                          <span className="text-sm font-medium">
                            {platform ?? "Platform"} — {KIND_TITLE[tab]}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          {createdAt && (
                            <span className="text-xs text-muted-foreground">
                              {formatRelativeTime(createdAt)}
                            </span>
                          )}
                          <CopyButton text={body} />
                        </div>
                      </div>
                      <Markdown
                        content={body.slice(0, 2000) + (body.length > 2000 ? "\n\n..." : "")}
                        className="max-h-96 overflow-y-auto text-sm"
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
