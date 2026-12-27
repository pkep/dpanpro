import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { sendResendEmail } from "../_shared/email-send.ts";
import { buildB2bQualificationVerifyEmail } from "../_shared/email-templates/b2b-public.ts";
import {
  addHours,
  addSeconds,
  buildQualificationLink,
  clean,
  expireIfStale,
  generateToken,
  hashSecret,
  isPast,
  MAX_CODE_ATTEMPTS,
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
    const code = clean(body.code);
    if (!reference || !/^\d{6}$/.test(code)) {
      return json({ error: "Référence et code à 6 chiffres requis" }, 400);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { data: rowData, error } = await supabase
      .from("b2b_qualification_requests").select("*").eq("reference", reference).maybeSingle();
    if (error) throw error;
    if (!rowData) return json({ error: "Demande introuvable" }, 404);
    const row = await expireIfStale(supabase, rowData as QualificationRow);
    if (row.status !== "code_sent") {
      return json({ error: "Ce code a déjà été validé ou la demande n'est plus active." }, 409);
    }
    if (isPast(row.code_expires_at)) {
      return json({ error: "Le code a expiré. Demandez un nouveau code." }, 400);
    }
    if ((row.code_attempts ?? 0) >= MAX_CODE_ATTEMPTS) {
      return json({ error: "Trop de tentatives. Demandez un nouveau code." }, 429);
    }
    const candidateHash = await hashSecret(code);
    if (candidateHash !== row.code_hash) {
      const attempts = (row.code_attempts ?? 0) + 1;
      await supabase
        .from("b2b_qualification_requests")
        .update({ code_attempts: attempts })
        .eq("id", row.id);
      return json({ error: "Code invalide", attemptsLeft: Math.max(0, MAX_CODE_ATTEMPTS - attempts) }, 400);
    }

    const token = generateToken();
    const tokenHash = await hashSecret(token);
    const tokenExpiresAt = addHours(VERIFY_TOKEN_TTL_HOURS);
    const resendAt = addSeconds(RESEND_COOLDOWN_SECONDS);
    const now = new Date().toISOString();

    const { error: updateError } = await supabase
      .from("b2b_qualification_requests")
      .update({
        status: "code_verified",
        code_hash: null,
        code_attempts: 0,
        code_verified_at: now,
        verify_token_hash: tokenHash,
        verify_token_expires_at: tokenExpiresAt,
        email_resend_count: 0,
        email_resend_available_at: resendAt,
      })
      .eq("id", row.id);
    if (updateError) throw updateError;

    const verifyUrl = buildQualificationLink(token);
    const email = buildB2bQualificationVerifyEmail({
      firstName: row.first_name,
      companyName: row.company_name,
      verifyUrl,
      expiresHours: VERIFY_TOKEN_TTL_HOURS,
    });
    const sent = await sendResendEmail({ to: [row.email], subject: email.subject, html: email.html });
    const availableAt = sent.ok ? resendAt : new Date().toISOString();
    await supabase
      .from("b2b_qualification_requests")
      .update({
        email_status: sent.ok ? "sent" : "failed",
        email_sent_at: sent.ok ? now : null,
        email_error: sent.ok ? null : (sent.error ?? "Échec d'envoi"),
        email_resend_available_at: availableAt,
      })
      .eq("id", row.id);

    return json({
      success: true,
      verified: true,
      emailSent: sent.ok,
      resendAvailableAt: availableAt,
    });
  } catch (error) {
    console.error("[verify-b2b-qualification-code] error:", error);
    return json({ error: error instanceof Error ? error.message : "Erreur interne" }, 500);
  }
});
