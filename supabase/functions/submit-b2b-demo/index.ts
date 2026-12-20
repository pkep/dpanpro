import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { generateB2bReference } from "../_shared/b2b-reference.ts";
import { sendResendEmail } from "../_shared/email-send.ts";
import { resolveB2bRecipients } from "../_shared/b2b-recipients.ts";
import { createCalendlyInvitee, formatCalendlyDate } from "../_shared/calendly-api.ts";
import {
  buildB2bDemoConfirmationEmail,
  buildB2bDemoRequestEmail,
  buildB2bDemoScheduledEmail,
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
    const startTimeInput = clean(body.startTime);
    const timezone = clean(body.timezone) || "Europe/Paris";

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

    let scheduledAt: string | null = null;
    let scheduledTimezone: string | null = null;
    let eventUri: string | null = null;
    let inviteeUri: string | null = null;
    let calendarUrl: string | null = null;

    if (calendlyUrl) {
      if (!startTimeInput) return json({ error: "Veuillez choisir un créneau" }, 400);
      const parsed = new Date(startTimeInput);
      if (Number.isNaN(parsed.getTime())) return json({ error: "Créneau invalide" }, 400);
      if (parsed.getTime() <= Date.now()) return json({ error: "Ce créneau est déjà passé" }, 400);

      const booking = await createCalendlyInvitee(calendlyUrl, {
        startTime: parsed.toISOString(),
        timezone,
        email,
        firstName,
        lastName,
      });
      scheduledAt = booking.scheduledAt;
      scheduledTimezone = booking.timezone;
      eventUri = booking.eventUri;
      inviteeUri = booking.inviteeUri;
      calendarUrl = booking.calendarUrl;
    }

    const reference = generateB2bReference("DEMO");
    const status = calendlyUrl ? "planifie" : "nouveau";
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
        status,
        scheduled_at: scheduledAt,
        scheduled_timezone: scheduledTimezone,
        calendly_event_uri: eventUri,
        calendly_invitee_uri: inviteeUri,
        calendar_url: calendarUrl,
      });
    if (insertError) throw insertError;

    let emailOk = false;
    let emailError: string | null = null;

    if (calendlyUrl && scheduledAt) {
      const formattedDate = formatCalendlyDate(scheduledAt, scheduledTimezone || timezone);
      const internalEmail = buildB2bDemoRequestEmail({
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
        scheduledLabel: formattedDate,
      });
      const recipients = await resolveB2bRecipients(supabase, "demo", "B2B_DEMO_EMAILS");
      const internalSent = await sendResendEmail({
        to: recipients,
        subject: internalEmail.subject,
        html: internalEmail.html,
        replyTo: email,
      });
      const scheduledEmail = buildB2bDemoScheduledEmail({
        reference,
        firstName,
        scheduledAt,
        timezone: scheduledTimezone || timezone,
        format,
        calendarUrl,
      });
      const prospectSent = await sendResendEmail({
        to: [email],
        subject: scheduledEmail.subject,
        html: scheduledEmail.html,
      });
      emailOk = internalSent.ok && prospectSent.ok;
      emailError = [internalSent.error, prospectSent.error].filter(Boolean).join("; ") || null;
    } else if (!calendlyUrl) {
      const internalEmail = buildB2bDemoRequestEmail({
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
      const recipients = await resolveB2bRecipients(supabase, "demo", "B2B_DEMO_EMAILS");
      const internalSent = await sendResendEmail({
        to: recipients,
        subject: internalEmail.subject,
        html: internalEmail.html,
        replyTo: email,
      });
      const confirmation = buildB2bDemoConfirmationEmail({ reference, firstName, calendlyUrl: null });
      const confirmationSent = await sendResendEmail({
        to: [email],
        subject: confirmation.subject,
        html: confirmation.html,
      });
      emailOk = internalSent.ok && confirmationSent.ok;
      emailError = [internalSent.error, confirmationSent.error].filter(Boolean).join("; ") || null;
    }

    await supabase
      .from("b2b_demo_requests")
      .update({
        email_status: emailOk ? "sent" : "failed",
        email_sent_at: emailOk ? new Date().toISOString() : null,
        email_error: emailOk ? null : emailError,
      })
      .eq("reference", reference);

    return json({
      success: true,
      reference,
      schedulingRequired: Boolean(calendlyUrl),
      calendlyUrl,
      status,
      scheduledAt,
      scheduledTimezone,
      calendarUrl,
    });
  } catch (error) {
    console.error("submit-b2b-demo error:", error);
    return json({ error: error instanceof Error ? error.message : "Erreur interne" }, 502);
  }
});
