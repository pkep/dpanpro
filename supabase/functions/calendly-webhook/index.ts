import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { verifyCalendlySignature } from "../_shared/calendly-signature.ts";
import { sendResendEmail } from "../_shared/email-send.ts";
import { resolveB2bRecipients } from "../_shared/b2b-recipients.ts";
import { buildB2bDemoRequestEmail, buildB2bDemoScheduledEmail } from "../_shared/email-templates/b2b-public.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

function normalizeEmail(value: unknown): string {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

function buildGoogleCalendarUrl(
  start: string | null,
  end: string | null,
  location: string | null,
): string | null {
  if (!start || !end) return null;
  const startDate = new Date(start);
  const endDate = new Date(end);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) return null;

  const compact = (date: Date) => date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: "Démo Dépan.Pro",
    dates: `${compact(startDate)}/${compact(endDate)}`,
  });
  if (location) params.set("location", location);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function extractLocation(scheduledEvent: Record<string, unknown> | null): string | null {
  const location = scheduledEvent?.location;
  if (!location || typeof location !== "object") return null;
  const loc = location as Record<string, unknown>;
  const value = loc.join_url ?? loc.location;
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

serve(async (req) => {
  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  const secret = Deno.env.get("CALENDLY_WEBHOOK_SECRET");
  if (!secret) {
    console.error("[calendly-webhook] CALENDLY_WEBHOOK_SECRET manquant");
    return json({ error: "CALENDLY_WEBHOOK_SECRET manquant" }, 500);
  }

  const rawBody = new Uint8Array(await req.arrayBuffer());
  const signatureHeader = req.headers.get("Calendly-Webhook-Signature");
  const valid = await verifyCalendlySignature(signatureHeader, rawBody, secret);
  if (!valid) {
    console.warn("[calendly-webhook] signature invalide");
    return json({ error: "Signature invalide" }, 401);
  }

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(new TextDecoder().decode(rawBody));
  } catch {
    return json({ error: "JSON invalide" }, 400);
  }

  const event = typeof body.event === "string" ? body.event : "";
  if (event !== "invitee.created" && event !== "invitee.canceled") {
    return json({ ok: true, ignored: true, event }, 200);
  }

  const payload = (body.payload && typeof body.payload === "object"
    ? body.payload
    : {}) as Record<string, unknown>;
  const inviteeUri = typeof payload.uri === "string" ? payload.uri : null;
  const inviteeEmail = normalizeEmail(payload.email);
  const scheduledEvent = (payload.scheduled_event && typeof payload.scheduled_event === "object"
    ? payload.scheduled_event
    : null) as Record<string, unknown> | null;
  const eventUri = typeof scheduledEvent?.uri === "string" ? scheduledEvent.uri : null;
  const startTime = typeof scheduledEvent?.start_time === "string" ? scheduledEvent.start_time : null;
  const endTime = typeof scheduledEvent?.end_time === "string" ? scheduledEvent.end_time : null;
  const timezone = typeof scheduledEvent?.timezone === "string"
    ? scheduledEvent.timezone
    : "Europe/Paris";
  const location = extractLocation(scheduledEvent);

  const tracking = (payload.tracking && typeof payload.tracking === "object"
    ? payload.tracking
    : {}) as Record<string, unknown>;
  const referenceCandidate = typeof tracking.utm_content === "string"
    ? tracking.utm_content.trim()
    : null;

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  let requestRow: Record<string, any> | null = null;

  if (inviteeUri) {
    const { data, error } = await supabase
      .from("b2b_demo_requests")
      .select("id, reference, first_name, last_name, company, email, phone, siret, team_size, format, objectives, status, scheduled_at")
      .eq("calendly_invitee_uri", inviteeUri)
      .maybeSingle();
    if (error) throw error;
    requestRow = data ?? null;
  }

  if (!requestRow && referenceCandidate) {
    const { data, error } = await supabase
      .from("b2b_demo_requests")
      .select("id, reference, first_name, last_name, company, email, phone, siret, team_size, format, objectives, status, scheduled_at")
      .eq("reference", referenceCandidate)
      .maybeSingle();
    if (error) throw error;
    requestRow = data ?? null;
  }

  if (!requestRow && inviteeEmail) {
    let query = supabase
      .from("b2b_demo_requests")
      .select("id, reference, first_name, last_name, company, email, phone, siret, team_size, format, objectives, status, scheduled_at")
      .ilike("email", inviteeEmail)
      .order("created_at", { ascending: false })
      .limit(1);
    query = event === "invitee.canceled"
      ? query.in("status", ["planifie", "annule"])
      : query.in("status", ["nouveau", "en_attente_creneau", "planifie"]);
    const { data, error } = await query;
    if (error) throw error;
    requestRow = (data ?? [])[0] ?? null;
  }

  if (!requestRow) {
    console.warn("[calendly-webhook] aucune demande de démo associée", {
      event,
      inviteeEmail,
      inviteeUri,
    });
    return json({ ok: true, matched: false, event }, 200);
  }

  const update = event === "invitee.created"
    ? {
      status: "planifie",
      scheduled_at: startTime,
      scheduled_timezone: timezone,
      calendly_event_uri: eventUri,
      calendly_invitee_uri: inviteeUri,
      calendar_url: buildGoogleCalendarUrl(startTime, endTime, location),
    }
    : {
      status: "annule",
      calendar_url: null,
    };

  const { error: updateError } = await supabase
    .from("b2b_demo_requests")
    .update(update)
    .eq("id", requestRow.id);
  if (updateError) throw updateError;

  if (event === "invitee.created" && requestRow.email && startTime && !requestRow.scheduled_at) {
    const formattedDate = new Intl.DateTimeFormat("fr-FR", {
      dateStyle: "full",
      timeStyle: "short",
      timeZone: timezone || "Europe/Paris",
    }).format(new Date(startTime));

    const internalEmail = buildB2bDemoRequestEmail({
      reference: requestRow.reference,
      firstName: requestRow.first_name || "",
      lastName: requestRow.last_name || "",
      company: requestRow.company || "",
      email: requestRow.email,
      phone: requestRow.phone || null,
      siret: requestRow.siret || "",
      teamSize: requestRow.team_size || null,
      format: requestRow.format || "visio",
      objectives: requestRow.objectives || "",
      scheduledLabel: formattedDate,
    });
    const recipients = await resolveB2bRecipients(supabase, "demo", "B2B_DEMO_EMAILS");
    const internalSent = await sendResendEmail({
      to: recipients,
      subject: internalEmail.subject,
      html: internalEmail.html,
      replyTo: requestRow.email,
    });

    const scheduledEmail = buildB2bDemoScheduledEmail({
      reference: requestRow.reference,
      firstName: requestRow.first_name || "Madame, Monsieur",
      scheduledAt: startTime,
      timezone,
      format: requestRow.format || "visio",
      calendarUrl: update.calendar_url,
    });
    const sent = await sendResendEmail({
      to: [requestRow.email],
      subject: scheduledEmail.subject,
      html: scheduledEmail.html,
    });
    const emailOk = internalSent.ok && sent.ok;
    const errors = [internalSent.error, sent.error].filter(Boolean).join("; ");
    await supabase
      .from("b2b_demo_requests")
      .update({
        email_status: emailOk ? "sent" : "failed",
        email_sent_at: emailOk ? new Date().toISOString() : null,
        email_error: emailOk ? null : errors,
      })
      .eq("id", requestRow.id);
  }

  console.log("[calendly-webhook] demande mise à jour", {
    event,
    reference: requestRow.reference,
    status: update.status,
    scheduledAt: startTime,
  });

  return json({
    ok: true,
    event,
    matched: true,
    reference: requestRow.reference,
    status: update.status,
  }, 200);
});
