import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { sendSMS } from "../_shared/sms/twilio.ts";
import { buildInterventionCancelledTechnicianSms } from "../_shared/sms/templates.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const CATEGORY_LABELS: Record<string, string> = {
  locksmith: "Serrurerie",
  plumbing: "Plomberie",
  electricity: "Électricité",
  glazing: "Vitrerie",
  heating: "Chauffage",
  aircon: "Climatisation",
};

interface RequestBody {
  interventionId: string;
  actorUserId?: string | null;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const body: RequestBody = await req.json();
    const interventionId = body.interventionId;
    if (!interventionId) {
      return new Response(JSON.stringify({ error: "interventionId requis" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let actorUserId = body.actorUserId ?? null;
    if (!actorUserId) {
      const authHeader = req.headers.get("Authorization");
      if (authHeader?.startsWith("Bearer ")) {
        const { data } = await supabase.auth.getUser(authHeader.slice(7));
        actorUserId = data.user?.id ?? null;
      }
    }

    const { data: intervention, error: interventionError } = await supabase
      .from("interventions")
      .select("id, category, city, tracking_code, technician_id, status")
      .eq("id", interventionId)
      .single();
    if (interventionError || !intervention) {
      return new Response(JSON.stringify({ error: "Intervention introuvable" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (intervention.status !== "cancelled") {
      return new Response(JSON.stringify({ sent: 0, failed: 0, skipped: 0, reason: "not_cancelled" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const technicianIds: string[] = [];
    if (intervention.technician_id) {
      technicianIds.push(intervention.technician_id);
    } else {
      const { data: attempts, error: attemptsError } = await supabase
        .from("dispatch_attempts")
        .select("technician_id")
        .eq("intervention_id", interventionId)
        .not("notified_at", "is", null)
        .in("status", ["pending", "accepted", "cancelled"]);
      if (attemptsError) throw attemptsError;
      for (const attempt of attempts ?? []) {
        if (attempt.technician_id) technicianIds.push(attempt.technician_id);
      }
    }

    const uniqueIds = [...new Set(technicianIds)].filter((id) => id !== actorUserId);
    if (uniqueIds.length === 0) {
      return new Response(JSON.stringify({ sent: 0, failed: 0, skipped: 0 }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: technicians, error: usersError } = await supabase
      .from("users")
      .select("id, phone, role, is_active")
      .in("id", uniqueIds)
      .eq("role", "technician")
      .eq("is_active", true);
    if (usersError) throw usersError;

    const categoryLabel = CATEGORY_LABELS[intervention.category] ?? intervention.category ?? "";
    let sent = 0;
    let failed = 0;
    let skipped = 0;

    for (const technician of technicians ?? []) {
      if (!technician.phone || !technician.phone.trim()) {
        skipped++;
        continue;
      }

      const { error: dedupError } = await supabase
        .from("intervention_cancellation_sms")
        .insert({
          intervention_id: interventionId,
          technician_id: technician.id,
        });
      if (dedupError) {
        skipped++;
        continue;
      }

      try {
        const message = buildInterventionCancelledTechnicianSms({
          categoryLabel,
          city: intervention.city ?? "",
          trackingCode: intervention.tracking_code,
        });
        const ok = await sendSMS(technician.phone, message, "[NotifyTechnicianCancellation]");
        if (ok) sent++;
        else failed++;
      } catch (e) {
        console.error("Cancellation SMS failed", technician.id, e);
        failed++;
      }
    }

    return new Response(JSON.stringify({ sent, failed, skipped }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("notify-technician-cancellation error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Erreur" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
