import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const kind = searchParams.get("kind") ?? "all";
  const limit = Math.min(Number(searchParams.get("limit") ?? 50), 100);

  const tables: Record<string, string> = {
    appeals: "generated_appeals",
    additional_info: "generated_additional_info",
    email_replies: "generated_email_replies",
    customer_replies: "generated_customer_replies",
  };

  const result: Record<string, unknown[]> = {};

  const kinds =
    kind === "all"
      ? ["appeals", "additional_info", "email_replies", "customer_replies"]
      : [kind];

  for (const k of kinds) {
    const table = tables[k];
    if (!table) continue;
    const { data } = await supabase
      .from(table)
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(limit);
    result[k] = data ?? [];
  }

  return NextResponse.json(result);
}
