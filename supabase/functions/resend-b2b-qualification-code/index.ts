import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { sendSMS } from "../_shared/sms/twilio.ts";
import { buildB2bQualificationCodeSms } from "../_shared/sms/templates.ts";
import {
  addMinutes,
  addSeconds,
  CODE_TTL_MINUTES,
  expireIfStale,
  generateOtp,
  hashSecret,
  isPast,
  MAX_CODE_RESENDS,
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
    const reference = typeof body.reference === "string" ? body.reference.trim() : "";
    if (!reference) return json({ error: "Référence requise" }, 400);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { data: rowData, error } = await supabase
      .from("b2b_qualification_requests").select("*").eq("reference", reference).maybeSingle();
    if (error) throw error;
    if (!rowData) return json({ error: "Demande introuvable" }, 404);
    let row = await expireIfStale(supabase, rowData as QualificationRow);
    if (row.status !== "code_sent") {
      return json({ error: "Le code SMS a déjà été validé ou la demande n'est plus active." }, 409);
    }
    if (row.code_resend_available_at && !isPast(row.code_resend_available_at)) {
      const retryAfterSeconds = Math.max(1, Math.ceil((new Date(row.code_resend_available_at).getTime() - Date.now()) / 1000));
      return json({ error: `Veuillez patienter ${retryAfterSeconds} s avant un nouveau code.`, retryAfterSeconds }, 429);
    }
    if ((row.code_resend_count ?? 0) >= MAX_CODE_RESENDS) {
      return json({ error: "Nombre maximum de renvois SMS atteint. Réessayez plus tard." }, 429);
    }

    const code = generateOtp();
    const resendAt = addSeconds(RESEND_COOLDOWN_SECONDS);
    const { error: updateError } = await supabase
      .from("b2b_qualification_requests")
      .update({
        code_hash: await hashSecret(code),
        code_expires_at: addMinutes(CODE_TTL_MINUTES),
        code_attempts: 0,
        code_resend_count: (row.code_resend_count ?? 0) + 1,
        code_resend_available_at: resendAt,
      })
      .eq("id", row.id);
    if (updateError) throw updateError;

    const sent = await sendSMS(row.phone, buildB2bQualificationCodeSms({ code }), "[B2BQualification]");
    if (!sent) return json({ error: "Échec de l'envoi du SMS de vérification" }, 502);
    return json({ success: true, sent: true, resendAvailableAt: resendAt });
  } catch (error) {
    console.error("[resend-b2b-qualification-code] error:", error);
    return json({ error: error instanceof Error ? error.message : "Erreur interne" }, 500);
  }
});
