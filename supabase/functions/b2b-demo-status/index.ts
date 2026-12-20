import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    let reference = (new URL(req.url).searchParams.get("reference") || "").trim();
    if (!reference && req.method === "POST") {
      try {
        const body = await req.json();
        reference = String(body?.reference || "").trim();
      } catch {
        // ignore
      }
    }
    if (!reference) return json({ error: "reference requise" }, 400);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { data, error } = await supabase
      .from("b2b_demo_requests")
      .select("reference, status, scheduled_at, scheduled_timezone, calendar_url, format, first_name")
      .eq("reference", reference)
      .maybeSingle();
    if (error) throw error;
    if (!data) return json({ error: "Demande introuvable" }, 404);

    return json({
      reference: data.reference,
      status: data.status,
      scheduledAt: data.scheduled_at,
      scheduledTimezone: data.scheduled_timezone,
      calendarUrl: data.calendar_url,
      format: data.format,
      firstName: data.first_name,
    });
  } catch (error) {
    console.error("b2b-demo-status error:", error);
    return json({ error: error instanceof Error ? error.message : "Erreur interne" }, 500);
  }
});
