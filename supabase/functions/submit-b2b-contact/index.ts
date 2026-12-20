import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { sendResendEmail } from "../_shared/email-send.ts";
import { resolveB2bRecipients } from "../_shared/b2b-recipients.ts";
import { generateB2bReference } from "../_shared/b2b-reference.ts";
import {
  buildB2bContactConfirmationEmail,
  buildB2bContactRequestEmail,
} from "../_shared/email-templates/b2b-public.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const REQUEST_TYPES = new Set([
  "devis",
  "intervention_urgente",
  "devenir_partenaire",
  "support_compte",
  "autre",
]);

function clean(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const body = await req.json();
    if (clean(body.website)) return json({ success: true, reference: "" });

    const requestType = clean(body.requestType);
    const firstName = clean(body.firstName);
    const lastName = clean(body.lastName);
    const company = clean(body.company) || null;
    const email = clean(body.email).toLowerCase();
    const phone = clean(body.phone) || null;
    const message = clean(body.message);
    const consent = body.consent === true || body.consent === "true";

    if (!REQUEST_TYPES.has(requestType)) return json({ error: "Type de demande invalide" }, 400);
    if (!firstName || !lastName) return json({ error: "Nom complet requis" }, 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Email invalide" }, 400);
    if (message.length < 20) return json({ error: "Le message doit contenir au moins 20 caractères" }, 400);
    if (message.length > 1000) return json({ error: "Le message est trop long" }, 400);
    if (!consent) return json({ error: "Consentement requis" }, 400);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const reference = generateB2bReference("CNT");
    const { error: insertError } = await supabase
      .from("b2b_contact_requests")
      .insert({
        reference,
        request_type: requestType,
        first_name: firstName,
        last_name: lastName,
        company,
        email,
        phone,
        message,
        consent,
        status: "nouveau",
      });
    if (insertError) throw insertError;

    const recipients = await resolveB2bRecipients(supabase, "b2b-contact-request", "B2B_CONTACT_EMAILS");
    const internal = buildB2bContactRequestEmail({
      reference,
      requestType,
      firstName,
      lastName,
      company,
      email,
      phone,
      message,
    });
    const internalResult = await sendResendEmail({
      to: recipients,
      subject: internal.subject,
      html: internal.html,
      replyTo: email,
    });

    const confirmation = buildB2bContactConfirmationEmail({ reference, firstName });
    const confirmationResult = await sendResendEmail({
      to: [email],
      subject: confirmation.subject,
      html: confirmation.html,
    });

    const emailOk = internalResult.ok && confirmationResult.ok;
    const errors = [internalResult.error, confirmationResult.error].filter(Boolean).join("; ");
    await supabase
      .from("b2b_contact_requests")
      .update({
        email_status: emailOk ? "sent" : "failed",
        email_sent_at: emailOk ? new Date().toISOString() : null,
        email_error: emailOk ? null : errors,
      })
      .eq("reference", reference);

    return json({ success: true, reference });
  } catch (error) {
    console.error("submit-b2b-contact error:", error);
    return json({ error: error instanceof Error ? error.message : "Erreur interne" }, 500);
  }
});
