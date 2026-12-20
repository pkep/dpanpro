import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";
import { parseEmailList } from "./email-send.ts";

export async function resolveB2bRecipients(
  supabase: SupabaseClient,
  action: string,
  envFallback: string,
): Promise<string[]> {
  const emails = new Set<string>();

  try {
    const { data } = await supabase
      .from("action_notification_recipients")
      .select("email")
      .eq("action", action)
      .maybeSingle();
    const list = (data?.email ?? []) as unknown;
    if (Array.isArray(list)) {
      for (const value of list) {
        if (typeof value === "string" && value.trim()) emails.add(value.trim());
      }
    } else if (typeof list === "string") {
      for (const value of parseEmailList(list)) emails.add(value);
    }
  } catch (error) {
    console.warn("[b2b-recipients] lecture action_notification_recipients échouée", error);
  }

  for (const value of parseEmailList(Deno.env.get(envFallback))) emails.add(value);
  for (const value of parseEmailList(Deno.env.get("CONTACT_EMAIL"))) emails.add(value);
  if (emails.size === 0) emails.add("contact@depan.pro");

  return [...emails];
}
