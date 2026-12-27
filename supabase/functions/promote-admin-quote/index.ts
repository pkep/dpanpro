import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { requireStaff, staffErrorStatus } from "../_shared/admin-auth.ts";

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
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const staff = await requireStaff(req, supabase);
    const body = await req.json();
    const quoteId = String(body.quoteId || "").trim();
    if (!quoteId) return json({ error: "quoteId requis" }, 400);

    const { data: quote, error } = await supabase
      .from("quotes")
      .select("*")
      .eq("id", quoteId)
      .maybeSingle();
    if (error) throw error;
    if (!quote) return json({ error: "Devis introuvable" }, 404);
    if (!["draft", "sent"].includes(String(quote.status))) {
      return json({ error: "Seul un devis brouillon ou envoyé peut être promu en intervention" }, 409);
    }
    if (quote.promoted_intervention_id) {
      return json({ error: "Ce devis a déjà été promu en intervention" }, 409);
    }

    const { data: lines, error: linesError } = await supabase
      .from("quote_lines")
      .select("*")
      .eq("quote_id", quoteId)
      .order("display_order", { ascending: true });
    if (linesError) throw linesError;
    if (!lines || lines.length === 0) return json({ error: "Le devis ne contient aucune ligne" }, 400);

    let technicianId: string | null = body.technicianId || quote.technician_id || null;
    let scheduledAt: string | null = null;
    if (body.scheduledAt) {
      const parsed = new Date(String(body.scheduledAt));
      if (Number.isNaN(parsed.getTime())) return json({ error: "Date de planification invalide" }, 400);
      if (parsed.getTime() <= Date.now()) return json({ error: "La date de planification doit être future" }, 400);
      scheduledAt = parsed.toISOString();
    } else if (body.scheduledAt === null) {
      scheduledAt = null;
    }

    // Fallback de rattachement client par email/téléphone si le devis n'a pas de client_id
    let clientId: string | null = quote.client_id || null;
    if (!clientId && quote.client_email) {
      const { data: byEmail } = await supabase
        .from("users").select("id, role").eq("email", String(quote.client_email).toLowerCase()).maybeSingle();
      if (byEmail?.id) clientId = byEmail.id;
    }
    if (!clientId && quote.client_phone) {
      const { data: byPhone } = await supabase
        .from("users").select("id, role").eq("phone", String(quote.client_phone)).maybeSingle();
      if (byPhone?.id) clientId = byPhone.id;
    }

    let status = "new";
    if (technicianId) status = scheduledAt ? "scheduled_assigned" : "assigned";

    const totalTtc = Number(quote.total_ttc ?? 0);
    const trackingCode = `DP-${crypto.randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase()}`;
    const { data: intervention, error: insertError } = await supabase
      .from("interventions")
      .insert({
        tracking_code: trackingCode,
        client_id: clientId,
        category: quote.category,
        title: quote.title,
        description: quote.description,
        address: quote.address || "",
        city: quote.city || "",
        postal_code: quote.postal_code || "",
        latitude: quote.latitude,
        longitude: quote.longitude,
        priority: quote.priority || "normal",
        status,
        is_active: true,
        client_first_name: quote.client_first_name,
        client_last_name: quote.client_last_name,
        client_email: quote.client_email,
        client_phone: quote.client_phone || "0000000000",
        billing_type: quote.billing_type || "client",
        b2b_partner_id: quote.b2b_partner_id,
        b2b_order_reference: body.b2bOrderReference || null,
        vat_rate: quote.billing_type === "b2b" && quote.vat_rate != null ? Number(quote.vat_rate) : null,
        technician_id: technicianId,
        scheduled_at: scheduledAt,
        estimated_price: totalTtc,
        prix_min: totalTtc,
        prix_max: totalTtc,
        questionnaire_answers: Array.isArray(quote.questionnaire_answers) && quote.questionnaire_answers.length
          ? quote.questionnaire_answers
          : lines.map((line) => line.label),
      })
      .select("id, tracking_code, status")
      .single();
    if (insertError) throw insertError;

    const quoteLinesPayload = lines.map((line, index) => ({
      intervention_id: intervention.id,
      line_type: line.line_type,
      label: line.label,
      description: line.description,
      base_price: line.base_price,
      multiplier: line.multiplier,
      calculated_price: line.calculated_price,
      display_order: index,
    }));
    const { error: linesInsertError } = await supabase.from("intervention_quotes").insert(quoteLinesPayload);
    if (linesInsertError) throw linesInsertError;

    await supabase.from("intervention_history_status").insert({
      intervention_id: intervention.id,
      status,
      changed_at: new Date().toISOString(),
    });

    const now = new Date().toISOString();
    const { error: updateError } = await supabase
      .from("quotes")
      .update({
        status: "promoted",
        promoted_at: now,
        promoted_intervention_id: intervention.id,
        updated_at: now,
      })
      .eq("id", quoteId);
    if (updateError) throw updateError;

    console.log("[promote-admin-quote] promoted", { quoteId, interventionId: intervention.id, by: staff.userId });
    return json({
      interventionId: intervention.id,
      trackingCode: intervention.tracking_code,
      status: intervention.status,
    });
  } catch (error) {
    const mapped = staffErrorStatus(error);
    if (mapped.status >= 500) console.error("promote-admin-quote error:", error);
    return json({ error: mapped.message }, mapped.status);
  }
});
