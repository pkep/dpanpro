import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { requireStaff, staffErrorStatus } from "../_shared/admin-auth.ts";
import { sendResendEmail } from "../_shared/email-send.ts";
import { buildB2bQualificationVerifyEmail } from "../_shared/email-templates/b2b-public.ts";
import {
  addHours,
  addSeconds,
  buildQualificationLink,
  expireIfStale,
  generateToken,
  hashSecret,
  isPast,
  MAX_EMAIL_RESENDS,
  RESEND_COOLDOWN_SECONDS,
  VERIFY_TOKEN_TTL_HOURS,
  type QualificationRow,
} from "../_shared/b2b-qualification.ts";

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
    const body = await req.json();
    const reference = typeof body.reference === "string" ? body.reference.trim() : "";
    const admin = body.admin === true;
    if (!reference) return json({ error: "Référence requise" }, 400);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    if (admin) await requireStaff(req, supabase);

    const { data: rowData, error } = await supabase
      .from("b2b_qualification_requests").select("*").eq("reference", reference).maybeSingle();
    if (error) throw error;
    if (!rowData) return json({ error: "Demande introuvable" }, 404);
    let row = await expireIfStale(supabase, rowData as QualificationRow);

    const allowed = admin ? ["code_verified", "expired"] : ["code_verified"];
    if (!allowed.includes(row.status)) {
      return json({ error: "La vérification email n'est pas disponible pour cette demande." }, 409);
    }
    if (!admin && row.email_resend_available_at && !isPast(row.email_resend_available_at)) {
      const retryAfterSeconds = Math.max(1, Math.ceil((new Date(row.email_resend_available_at).getTime() - Date.now()) / 1000));
      return json({ error: `Veuillez patienter ${retryAfterSeconds} s avant un nouvel email.`, retryAfterSeconds }, 429);
    }
    if (!admin && (row.email_resend_count ?? 0) >= MAX_EMAIL_RESENDS) {
      return json({ error: "Nombre maximum de renvois d'email atteint." }, 429);
    }

    const token = generateToken();
    const tokenHash = await hashSecret(token);
    const resendAt = addSeconds(RESEND_COOLDOWN_SECONDS);
    const nextCount = admin ? 1 : (row.email_resend_count ?? 0) + 1;
    const { error: updateError } = await supabase
      .from("b2b_qualification_requests")
      .update({
        status: row.status === "expired" ? "code_verified" : row.status,
        verify_token_hash: tokenHash,
        verify_token_expires_at: addHours(VERIFY_TOKEN_TTL_HOURS),
        email_resend_count: nextCount,
        email_resend_available_at: resendAt,
        email_status: "pending",
        email_error: null,
      })
      .eq("id", row.id);
    if (updateError) throw updateError;

    const email = buildB2bQualificationVerifyEmail({
      firstName: row.first_name,
      companyName: row.company_name,
      verifyUrl: buildQualificationLink(token),
      expiresHours: VERIFY_TOKEN_TTL_HOURS,
    });
    const sent = await sendResendEmail({ to: [row.email], subject: email.subject, html: email.html });
    if (!sent.ok) {
      await supabase
        .from("b2b_qualification_requests")
        .update({ email_status: "failed", email_error: sent.error ?? "Échec d'envoi", email_resend_available_at: new Date().toISOString() })
        .eq("id", row.id);
      return json({ error: sent.error || "Échec de l'envoi de l'email" }, 502);
    }
    await supabase
      .from("b2b_qualification_requests")
      .update({ email_status: "sent", email_sent_at: new Date().toISOString(), email_error: null })
      .eq("id", row.id);
    return json({ success: true, sent: true, resendAvailableAt: resendAt });
  } catch (error) {
    const status = (error instanceof Error && (error.message === "AUTH_REQUIRED" || error.message === "FORBIDDEN"))
      ? staffErrorStatus(error).status : 500;
    console.error("[resend-b2b-qualification-email] error:", error);
    return json({ error: error instanceof Error ? error.message : "Erreur interne" }, status);
  }
});
