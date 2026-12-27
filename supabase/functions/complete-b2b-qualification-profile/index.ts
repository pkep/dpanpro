import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { sendResendEmail } from "../_shared/email-send.ts";
import { resolveB2bRecipients } from "../_shared/b2b-recipients.ts";
import {
  buildB2bQualificationReceivedEmail,
  buildB2bQualificationRequestEmail,
} from "../_shared/email-templates/b2b-public.ts";
import {
  ACTIVITY_TYPE_LABELS,
  addHours,
  expireIfStale,
  hashSecret,
  isPast,
  MANAGED_SITES_LABELS,
  PROFILE_TOKEN_TTL_HOURS,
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

export async function handleCompleteProfile(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const body = await req.json();
    const profileToken = typeof body.profileToken === "string" ? body.profileToken.trim() : "";
    const activityType = typeof body.activityType === "string" ? body.activityType.trim() : "";
    const managedSitesCount = typeof body.managedSitesCount === "string" ? body.managedSitesCount.trim() : "";
    if (!profileToken) return json({ error: "Session invalide" }, 401);
    if (!Object.prototype.hasOwnProperty.call(ACTIVITY_TYPE_LABELS, activityType)) {
      return json({ error: "Type d'activité invalide" }, 400);
    }
    if (!Object.prototype.hasOwnProperty.call(MANAGED_SITES_LABELS, managedSitesCount)) {
      return json({ error: "Nombre de sites invalide" }, 400);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const tokenHash = await hashSecret(profileToken);
    const { data: rowData, error } = await supabase
      .from("b2b_qualification_requests")
      .select("*")
      .eq("profile_token_hash", tokenHash)
      .maybeSingle();
    if (error) throw error;
    if (!rowData) return json({ error: "Session expirée ou invalide" }, 401);
    const row = await expireIfStale(supabase, rowData as QualificationRow);
    if (isPast(row.profile_token_expires_at)) {
      return json({ error: "Session expirée. Demandez un nouvel email de vérification." }, 401);
    }
    if (row.status !== "email_verified") {
      return json({ error: "Cette demande a déjà été envoyée ou n'est plus modifiable à cette étape." }, 409);
    }

    const now = new Date().toISOString();
    const { error: updateError } = await supabase
      .from("b2b_qualification_requests")
      .update({
        activity_type: activityType,
        managed_sites_count: managedSitesCount,
        profile_completed_at: now,
        status: "pending_review",
        profile_token_expires_at: addHours(PROFILE_TOKEN_TTL_HOURS),
      })
      .eq("id", row.id);
    if (updateError) throw updateError;

    const updated: QualificationRow = {
      ...row,
      activity_type: activityType,
      managed_sites_count: managedSitesCount,
      status: "pending_review",
    };

    const confirmation = buildB2bQualificationReceivedEmail({
      firstName: updated.first_name,
      reference: updated.reference,
      companyName: updated.company_name,
      activityType,
      managedSitesCount,
    });
    const confirmationResult = await sendResendEmail({
      to: [updated.email],
      subject: confirmation.subject,
      html: confirmation.html,
    });

    const recipients = await resolveB2bRecipients(supabase, "qualification", "B2B_QUALIFICATION_EMAILS");
    const internal = buildB2bQualificationRequestEmail({
      reference: updated.reference,
      firstName: updated.first_name,
      lastName: updated.last_name,
      companyName: updated.company_name,
      siret: updated.siret,
      email: updated.email,
      phone: updated.phone,
      activityType,
      managedSitesCount,
    });
    const internalResult = await sendResendEmail({
      to: recipients,
      subject: internal.subject,
      html: internal.html,
      replyTo: updated.email,
    });

    const ok = confirmationResult.ok && internalResult.ok;
    await supabase
      .from("b2b_qualification_requests")
      .update({
        email_status: ok ? "sent" : "failed",
        email_sent_at: ok ? new Date().toISOString() : null,
        email_error: ok ? null : [confirmationResult.error, internalResult.error].filter(Boolean).join("; "),
      })
      .eq("id", row.id);

    return json({ success: true, status: "pending_review" });
  } catch (error) {
    console.error("[complete-b2b-qualification-profile] error:", error);
    return json({ error: error instanceof Error ? error.message : "Erreur interne" }, 500);
  }
}

serve(handleCompleteProfile);
