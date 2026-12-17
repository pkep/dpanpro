import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: unknown) => {
  console.log(`[ESCALATE-INTERVENTION] ${step}${details ? ` - ${JSON.stringify(details)}` : ""}`);
};

interface RequestBody {
  interventionId: string;
  serviceStarted: boolean;
  reason?: string;
  notes?: string;
  photos?: string[];
  customerConsent: boolean;
  signatureData?: string;
  signatureId?: string;
  prestationName?: string;
  category?: string;
}

const ESCALATABLE = ["assigned", "on_route", "arrived", "in_progress"];

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body: RequestBody = await req.json();
    if (!body?.interventionId) {
      return new Response(JSON.stringify({ error: "interventionId is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: intervention, error } = await supabase
      .from("interventions")
      .select("id, status")
      .eq("id", body.interventionId)
      .maybeSingle();

    if (error || !intervention) {
      return new Response(JSON.stringify({ error: "Intervention not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!ESCALATABLE.includes(intervention.status)) {
      return new Response(
        JSON.stringify({ error: `Cette intervention ne peut pas être escaladée (statut: ${intervention.status})` }),
        { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const now = new Date().toISOString();
    const { error: updateError } = await supabase
      .from("interventions")
      .update({
        service_started: body.serviceStarted,
        billing_mode: body.serviceStarted ? "full_service" : "call_out_fee",
        escalation_reason: body.reason ?? null,
        escalation_notes: body.notes ?? null,
        escalation_photos: body.photos ?? null,
        customer_consent: body.customerConsent,
        escalation_consent_signature_data: body.signatureData ?? null,
        escalation_consent_signed_at: body.signatureData ? now : null,
        escalation_consent_signature_id: body.signatureId ?? null,
        escalation_requested_at: now,
      } as never)
      .eq("id", body.interventionId);

    if (updateError) throw updateError;

    logStep("Escalation requested", { interventionId: body.interventionId });

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    logStep("ERROR", { message });
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
