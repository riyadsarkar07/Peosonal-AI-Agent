"use client";

import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import type { Chat } from "@/lib/types";

export function useChats() {
  const queryClient = useQueryClient();

  const { data: chats = [], isLoading, refetch } = useQuery<Chat[]>({
    queryKey: ["chats"],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("chats")
        .select("*")
        .order("updated_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data as Chat[];
    },
  });

  const invalidate = React.useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["chats"] });
  }, [queryClient]);

  return { chats, isLoading, refetch, invalidate };
}
