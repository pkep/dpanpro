import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";
import { parseEmailList } from "./email-send.ts";

export async function resolveB2bRecipients(
  supabase: SupabaseClient,
  action: "contact" | "demo" | "qualification",
  envFallback: string,
): Promise<string[]> {
  const emails = new Set<string>();

  try {
    const { data } = await supabase
      .from("b2b_notification_recipients")
      .select("email")
      .eq("action", action);
    for (const row of (data ?? []) as Array<{ email?: string }>) {
      if (typeof row.email === "string" && row.email.trim()) emails.add(row.email.trim());
    }
  } catch (error) {
    console.warn("[b2b-recipients] lecture b2b_notification_recipients échouée", error);
  }

  for (const value of parseEmailList(Deno.env.get(envFallback))) emails.add(value);
  for (const value of parseEmailList(Deno.env.get("CONTACT_EMAIL"))) emails.add(value);
  if (emails.size === 0) emails.add("contact@depan.pro");

  return [...emails];
}
