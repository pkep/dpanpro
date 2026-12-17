import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const supers = createClient(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
);

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { interventionId, reason } = await req.json();
    if (!interventionId) {
      return new Response(JSON.stringify({ error: "interventionId is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const now = new Date().toISOString();
    const patch: Record<string, unknown> = {
      status: "cancelled_escalation_declined",
      customer_consent: false,
      escalation_completed_at: now,
    };
    if (reason) patch.escalation_notes = reason;

    const { error } = await supers
      .from("interventions")
      .update(patch as never)
      .eq("id", interventionId);
    if (error) throw error;

    // Notification statut (générique) au client
    try {
      await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/notify-status-change`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
          apikey: Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ interventionId, newStatus: "cancelled_escalation_declined" }),
      });
    } catch (e) {
      console.error("[DECLINE-ESCALATION] notify-status-change failed:", e);
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[DECLINE-ESCALATION] Error:", message);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
