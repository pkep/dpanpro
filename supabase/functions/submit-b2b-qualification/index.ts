import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { generateB2bReference } from "../_shared/b2b-reference.ts";
import { sendSMS } from "../_shared/sms/twilio.ts";
import { buildB2bQualificationCodeSms } from "../_shared/sms/templates.ts";
import {
  addMinutes,
  addSeconds,
  clean,
  CODE_TTL_MINUTES,
  digitsOnly,
  expireIfStale,
  generateOtp,
  getClientIp,
  hashSecret,
  isValidEmail,
  isValidPhone,
  MAX_REQUESTS_PER_EMAIL_24H,
  MAX_REQUESTS_PER_IP_24H,
  normalizeEmail,
  OPEN_STATUSES,
  RESEND_COOLDOWN_SECONDS,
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
    if (clean(body.website)) return json({ success: true, reference: "" });

    const siret = digitsOnly(body.siret);
    const companyName = clean(body.companyName);
    const firstName = clean(body.firstName);
    const lastName = clean(body.lastName);
    const phone = clean(body.phone);
    const email = normalizeEmail(body.email);
    const consent = body.consent === true || body.consent === "true";
    const ip = getClientIp(req);

    if (!/^\d{14}$/.test(siret)) return json({ error: "SIRET invalide (14 chiffres)" }, 400);
    if (!companyName) return json({ error: "La société est requise" }, 400);
    if (!firstName || !lastName) return json({ error: "Nom et prénom requis" }, 400);
    if (!isValidPhone(phone)) return json({ error: "Numéro de téléphone invalide" }, 400);
    if (!isValidEmail(email)) return json({ error: "Email invalide" }, 400);
    if (!consent) return json({ error: "Consentement requis" }, 400);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // Q4 — email déjà utilisé par un compte existant
    const { data: existingUser } = await supabase
      .from("users")
      .select("id")
      .eq("email", email)
      .maybeSingle();
    if (existingUser) return json({ error: "Cet email existe déjà" }, 409);

    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { count: emailCount } = await supabase
      .from("b2b_qualification_requests")
      .select("id", { count: "exact", head: true })
      .eq("email", email)
      .gte("created_at", since);
    if ((emailCount ?? 0) >= MAX_REQUESTS_PER_EMAIL_24H) {
      return json({ error: "Trop de demandes pour cet email. Réessayez plus tard." }, 429);
    }
    if (ip) {
      const { count: ipCount } = await supabase
        .from("b2b_qualification_requests")
        .select("id", { count: "exact", head: true })
        .eq("ip_address", ip)
        .gte("created_at", since);
      if ((ipCount ?? 0) >= MAX_REQUESTS_PER_IP_24H) {
        return json({ error: "Trop de demandes depuis cette connexion. Réessayez plus tard." }, 429);
      }
    }

    // Q17 — demande ouverte existante : réutiliser la même référence
    const { data: openRows } = await supabase
      .from("b2b_qualification_requests")
      .select("*")
      .eq("email", email)
      .in("status", [...OPEN_STATUSES])
      .order("created_at", { ascending: false })
      .limit(1);
    let existing = (openRows?.[0] as QualificationRow | undefined) ?? null;
    if (existing) existing = await expireIfStale(supabase, existing);

    if (existing && existing.status !== "expired") {
      if (["code_verified", "email_verified", "pending_review"].includes(existing.status)) {
        return json({
          success: true,
          reference: existing.reference,
          phone: existing.phone,
          status: existing.status,
          resendAvailableAt: existing.email_resend_available_at,
        });
      }

      // status === code_sent : renvoyer le code sauf si cooldown actif
      const cooldownActive = existing.code_resend_available_at
        && new Date(existing.code_resend_available_at).getTime() > Date.now();
      const newCode = cooldownActive ? null : generateOtp();
      const { data: updated, error: updateError } = await supabase
        .from("b2b_qualification_requests")
        .update({
          first_name: firstName,
          last_name: lastName,
          full_name: `${firstName} ${lastName}`.trim(),
          siret,
          company_name: companyName,
          phone,
          consent: true,
          ip_address: ip,
          ...(newCode ? {
            code_hash: await hashSecret(newCode),
            code_expires_at: addMinutes(CODE_TTL_MINUTES),
            code_attempts: 0,
            code_resend_count: 0,
            code_resend_available_at: addSeconds(RESEND_COOLDOWN_SECONDS),
          } : {}),
        })
        .eq("id", existing.id)
        .select("*")
        .single();
      if (updateError) throw updateError;

      if (newCode) {
        const sent = await sendSMS(phone, buildB2bQualificationCodeSms({ code: newCode }), "[B2BQualification]");
        if (!sent) {
          return json({ error: "Échec de l'envoi du SMS de vérification" }, 502);
        }
      }
      return json({
        success: true,
        reference: (updated as QualificationRow).reference,
        phone,
        status: "code_sent",
        resendAvailableAt: (updated as QualificationRow).code_resend_available_at,
      });
    }

    const code = generateOtp();
    const codeHash = await hashSecret(code);
    const reference = generateB2bReference("B2B");
    const expiresAt = addMinutes(CODE_TTL_MINUTES);
    const resendAt = addSeconds(RESEND_COOLDOWN_SECONDS);
    const { error: insertError } = await supabase
      .from("b2b_qualification_requests")
      .insert({
        reference,
        first_name: firstName,
        last_name: lastName,
        full_name: `${firstName} ${lastName}`.trim(),
        siret,
        company_name: companyName,
        phone,
        email,
        consent: true,
        status: "code_sent",
        code_hash: codeHash,
        code_expires_at: expiresAt,
        code_attempts: 0,
        code_resend_count: 0,
        code_resend_available_at: resendAt,
        ip_address: ip,
      });
    if (insertError) throw insertError;

    const sent = await sendSMS(phone, buildB2bQualificationCodeSms({ code }), "[B2BQualification]");
    if (!sent) {
      await supabase.from("b2b_qualification_requests").delete().eq("reference", reference);
      return json({ error: "Échec de l'envoi du SMS de vérification" }, 502);
    }

    return json({
      success: true,
      reference,
      phone,
      status: "code_sent",
      resendAvailableAt: resendAt,
    });
  } catch (error) {
    console.error("[submit-b2b-qualification] error:", error);
    return json({ error: error instanceof Error ? error.message : "Erreur interne" }, 500);
  }
});
