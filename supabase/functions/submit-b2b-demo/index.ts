import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { sendResendEmail } from "../_shared/email-send.ts";
import { resolveB2bRecipients } from "../_shared/b2b-recipients.ts";
import { generateB2bReference } from "../_shared/b2b-reference.ts";
import {
  buildB2bDemoConfirmationEmail,
  buildB2bDemoRequestEmail,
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

const FORMATS = new Set(["visio", "site", "telephone"]);

function clean(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const body = await req.json();
    if (clean(body.website)) return json({ success: true, reference: "" });

    const firstName = clean(body.firstName);
    const lastName = clean(body.lastName);
    const company = clean(body.company);
    const email = clean(body.email).toLowerCase();
    const phone = clean(body.phone) || null;
    const siret = clean(body.siret).replace(/\s/g, "");
    const teamSize = clean(body.teamSize) || null;
    const format = clean(body.format) || "visio";
    const objectives = clean(body.objectives);
    const consent = body.consent === true || body.consent === "true";

    if (!firstName || !lastName) return json({ error: "Nom complet requis" }, 400);
    if (!company) return json({ error: "Société requise" }, 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Email invalide" }, 400);
    if (!/^\d{14}$/.test(siret)) return json({ error: "SIRET invalide (14 chiffres)" }, 400);
    if (!FORMATS.has(format)) return json({ error: "Format invalide" }, 400);
    if (objectives.length < 20) return json({ error: "Les objectifs doivent contenir au moins 20 caractères" }, 400);
    if (objectives.length > 1000) return json({ error: "Les objectifs sont trop longs" }, 400);
    if (!consent) return json({ error: "Consentement requis" }, 400);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: settings } = await supabase
      .from("site_settings")
      .select("setting_key, setting_value")
      .in("setting_key", ["b2b_demo_calendly_enabled", "b2b_demo_calendly_url"]);
    const settingsMap = new Map((settings ?? []).map((s) => [s.setting_key, s.setting_value]));
    const calendlyEnabled = String(settingsMap.get("b2b_demo_calendly_enabled") ?? "false") === "true";
    const calendlyUrl = calendlyEnabled
      ? (settingsMap.get("b2b_demo_calendly_url") || null)
      : null;

    const reference = generateB2bReference("DEMO");
    const { error: insertError } = await supabase
      .from("b2b_demo_requests")
      .insert({
        reference,
        first_name: firstName,
        last_name: lastName,
        company,
        email,
        phone,
        siret,
        team_size: teamSize,
        format,
        objectives,
        consent,
        status: calendlyUrl ? "en_attente_creneau" : "nouveau",
      });
    if (insertError) throw insertError;

    const recipients = await resolveB2bRecipients(supabase, "b2b-demo-request", "B2B_DEMO_EMAILS");
    const internal = buildB2bDemoRequestEmail({
      reference,
      firstName,
      lastName,
      company,
      email,
      phone,
      siret,
      teamSize,
      format,
      objectives,
    });
    const internalResult = await sendResendEmail({
      to: recipients,
      subject: internal.subject,
      html: internal.html,
      replyTo: email,
    });

    const confirmation = buildB2bDemoConfirmationEmail({
      reference,
      firstName,
      calendlyUrl,
    });
    const confirmationResult = await sendResendEmail({
      to: [email],
      subject: confirmation.subject,
      html: confirmation.html,
    });

    const emailOk = internalResult.ok && confirmationResult.ok;
    const errors = [internalResult.error, confirmationResult.error].filter(Boolean).join("; ");
    await supabase
      .from("b2b_demo_requests")
      .update({
        email_status: emailOk ? "sent" : "failed",
        email_sent_at: emailOk ? new Date().toISOString() : null,
        email_error: emailOk ? null : errors,
      })
      .eq("reference", reference);

    return json({ success: true, reference, schedulingRequired: Boolean(calendlyUrl), calendlyUrl });
  } catch (error) {
    console.error("submit-b2b-demo error:", error);
    return json({ error: error instanceof Error ? error.message : "Erreur interne" }, 500);
  }
});
