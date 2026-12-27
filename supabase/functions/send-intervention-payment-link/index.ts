import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { requireStaff, staffErrorStatus } from "../_shared/admin-auth.ts";
import { sendResendEmail } from "../_shared/email-send.ts";
import { getAppBaseUrl } from "../_shared/app-url.ts";
import { sendSMS } from "../_shared/sms/twilio.ts";
import { buildPaymentLinkSms } from "../_shared/sms/templates.ts";
import { buildPaymentLinkEmailHtml } from "../_shared/email-templates/payment-link.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const ALLOWED_STATUSES = new Set(["assigned", "on_route", "arrived", "in_progress", "completed"]);

const CATEGORY_LABELS: Record<string, string> = {
  locksmith: "Serrurerie",
  plumbing: "Plomberie",
  electricity: "Électricité",
  glazing: "Vitrerie",
  heating: "Chauffage",
  aircon: "Climatisation",
};

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object") {
    const err = error as { message?: string; code?: string; details?: string };
    const parts = [err.message, err.details, err.code ? `[${err.code}]` : ""].filter(Boolean);
    if (parts.length) return parts.join(" ");
  }
  return typeof error === "string" && error ? error : "Erreur interne";
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  try {
    const staff = await requireStaff(req, supabase);
    const body = await req.json().catch(() => ({}));
    const interventionId = typeof body.interventionId === "string" ? body.interventionId.trim() : "";
    if (!interventionId) return json({ error: "interventionId requis" }, 400);
    const requestedChannels = (body.channels && typeof body.channels === "object")
      ? body.channels as { email?: unknown; sms?: unknown }
      : undefined;

    const { data: intervention, error: interventionError } = await supabase
      .from("interventions")
      .select("*")
      .eq("id", interventionId)
      .maybeSingle();
    if (interventionError) throw interventionError;
    if (!intervention) return json({ error: "Intervention introuvable" }, 404);

    if (intervention.billing_type === "b2b" || intervention.b2b_partner_id) {
      return json({ error: "Intervention B2B : aucun paiement client à envoyer" }, 409);
    }
    if (!ALLOWED_STATUSES.has(String(intervention.status ?? ""))) {
      return json({ error: "Cette intervention n'est pas au statut permettant l'envoi d'un lien de paiement" }, 409);
    }

    const { data: latestAuth } = await supabase
      .from("payment_authorizations")
      .select("status")
      .eq("intervention_id", interventionId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (latestAuth && (latestAuth.status === "authorized" || latestAuth.status === "captured")) {
      return json({
        error: latestAuth.status === "captured"
          ? "Le paiement de cette intervention est déjà encaissé"
          : "Le paiement de cette intervention est déjà autorisé par le client",
      }, 409);
    }

    let clientEmail = typeof intervention.client_email === "string" ? intervention.client_email.trim() : "";
    let clientPhone = typeof intervention.client_phone === "string" ? intervention.client_phone.trim() : "";
    let clientFirstName = typeof intervention.client_first_name === "string" ? intervention.client_first_name.trim() : "";
    let isCompany = false;

    if (intervention.client_id) {
      const { data: clientUser } = await supabase
        .from("users")
        .select("email, phone, first_name, is_company")
        .eq("id", intervention.client_id)
        .maybeSingle();
      if (clientUser) {
        if (!clientEmail) clientEmail = String(clientUser.email ?? "").trim();
        if (!clientPhone) clientPhone = String(clientUser.phone ?? "").trim();
        if (!clientFirstName) clientFirstName = String(clientUser.first_name ?? "").trim();
        isCompany = clientUser.is_company === true;
      }
    }

    if (!clientEmail) {
      return json({ error: "Email client requis pour envoyer le lien de paiement" }, 400);
    }

    const { data: quoteLines, error: linesError } = await supabase
      .from("intervention_quotes")
      .select("calculated_price")
      .eq("intervention_id", interventionId);
    if (linesError) throw linesError;
    const { data: approvedMods, error: modsError } = await supabase
      .from("quote_modifications")
      .select("total_additional_amount")
      .eq("intervention_id", interventionId)
      .eq("status", "approved");
    if (modsError) throw modsError;

    const totalHt = round2(
      (quoteLines ?? []).reduce((sum, line) => sum + Number(line.calculated_price ?? 0), 0)
      + (approvedMods ?? []).reduce((sum, mod) => sum + Number(mod.total_additional_amount ?? 0), 0),
    );
    if (totalHt <= 0) {
      return json({ error: "Aucun devis valide (montant > 0) n'est enregistré pour cette intervention" }, 400);
    }

    const { data: service } = await supabase
      .from("services")
      .select("vat_rate_individual, vat_rate_professional")
      .eq("code", intervention.category)
      .maybeSingle();
    let vatRate = isCompany ? 20 : 10;
    if (service) {
      const individual = Number(service.vat_rate_individual);
      const professional = Number(service.vat_rate_professional);
      if (isCompany && Number.isFinite(professional)) vatRate = professional;
      else if (!isCompany && Number.isFinite(individual)) vatRate = individual;
    }
    const vatAmount = round2(totalHt * (vatRate / 100));
    const amountTtc = round2(totalHt + vatAmount);

    const paymentUrl = `${getAppBaseUrl()}/authorize-payment/${interventionId}`;
    const emailRequested = requestedChannels?.email !== false;
    const smsRequested = requestedChannels?.sms === true
      || (requestedChannels?.sms === undefined && Boolean(clientPhone));

    const errors: string[] = [];
    let emailSent = false;
    let smsSent = false;

    if (emailRequested) {
      const email = buildPaymentLinkEmailHtml({
        firstName: clientFirstName,
        trackingCode: String(intervention.tracking_code ?? ""),
        categoryLabel: CATEGORY_LABELS[String(intervention.category ?? "")] ?? String(intervention.category ?? "Intervention"),
        address: [intervention.address, intervention.postal_code, intervention.city].filter(Boolean).join(", "),
        amountTtc,
        paymentUrl,
      });
      const res = await sendResendEmail({ to: [clientEmail], subject: email.subject, html: email.html });
      emailSent = res.ok;
      if (!res.ok) errors.push(`Email: ${res.error || "échec d'envoi"}`);
    }

    if (smsRequested) {
      if (!clientPhone) {
        errors.push("SMS: numéro de téléphone manquant");
      } else {
        const message = buildPaymentLinkSms({
          trackingCode: String(intervention.tracking_code ?? ""),
          amountTtc,
          paymentUrl,
        });
        smsSent = await sendSMS(clientPhone, message, "[PaymentLink]");
        if (!smsSent) errors.push("SMS: échec d'envoi");
      }
    }

    const sentChannels = [emailSent ? "email" : null, smsSent ? "SMS" : null].filter(Boolean).join(" + ");
    try {
      await supabase.from("intervention_history").insert({
        intervention_id: interventionId,
        user_id: staff.userId,
        action: "payment_link_sent",
        comment: sentChannels
          ? `Lien de paiement envoyé par ${sentChannels} (${amountTtc.toFixed(2)} € TTC)`
          : `Tentative d'envoi du lien de paiement échouée (${amountTtc.toFixed(2)} € TTC)`,
      });
    } catch (historyError) {
      console.warn("[send-intervention-payment-link] history insert failed:", historyError);
    }

    return json({
      success: emailSent || smsSent,
      link: paymentUrl,
      amountTtc,
      emailSent,
      smsSent,
      errors,
    });
  } catch (error) {
    const message = errorMessage(error);
    const staffStatus = error instanceof Error && (error.message === "AUTH_REQUIRED" || error.message === "FORBIDDEN")
      ? staffErrorStatus(error).status
      : null;
    console.error("[send-intervention-payment-link] error:", error);
    return json({ error: message }, staffStatus ?? 500);
  }
});
