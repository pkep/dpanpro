import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { requireStaff, staffErrorStatus } from "../_shared/admin-auth.ts";
import { sendResendEmail } from "../_shared/email-send.ts";
import {
  buildB2bQualificationRejectedEmail,
  buildB2bQualificationVerifyEmail,
} from "../_shared/email-templates/b2b-public.ts";
import {
  addHours,
  addSeconds,
  buildQualificationLink,
  digitsOnly,
  EXPIRABLE_STATUSES,
  expireIfStale,
  generateToken,
  hashSecret,
  isValidEmail,
  mapAdminRow,
  REQUEST_EXPIRY_DAYS,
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

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  try {
    const staff = await requireStaff(req, supabase);
    const body = await req.json();
    const action = typeof body.action === "string" ? body.action.trim() : "";

    if (action === "list") {
      const cutoff = new Date(Date.now() - REQUEST_EXPIRY_DAYS * 24 * 60 * 60 * 1000).toISOString();
      await supabase
        .from("b2b_qualification_requests")
        .update({ status: "expired" })
        .in("status", [...EXPIRABLE_STATUSES])
        .lt("updated_at", cutoff);
      const { data, error } = await supabase
        .from("b2b_qualification_requests")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      const rows = ((data ?? []) as QualificationRow[]).map((row) => ({
        ...mapAdminRow(row),
        activityLabel: row.activity_type,
        managedSitesLabel: row.managed_sites_count,
      }));
      return json({ success: true, requests: rows });
    }

    if (action === "approve") {
      const id = typeof body.id === "string" ? body.id : "";
      if (!id) return json({ error: "Identifiant de demande requis" }, 400);
      const { data: rowData, error } = await supabase
        .from("b2b_qualification_requests").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      if (!rowData) return json({ error: "Demande introuvable" }, 404);
      const row = rowData as QualificationRow;
      if (row.status !== "pending_review") {
        return json({ error: "Seule une demande en attente de validation peut être convertie." }, 409);
      }

      const p = (body.partner ?? {}) as Record<string, unknown>;
      const companyName = String(p.companyName ?? row.company_name ?? "").trim();
      const siret = digitsOnly(p.siret ?? row.siret);
      const contactEmail = String(p.contactEmail ?? row.email ?? "").trim().toLowerCase();
      const contactFirstname = String(p.contactFirstname ?? row.first_name ?? "").trim();
      const contactLastname = String(p.contactLastname ?? row.last_name ?? "").trim();
      const contactPhone = String(p.contactPhone ?? row.phone ?? "").trim();
      if (!companyName) return json({ error: "Nom de société requis" }, 400);
      if (!/^\d{14}$/.test(siret)) return json({ error: "SIRET invalide (14 chiffres)" }, 400);
      if (!isValidEmail(contactEmail)) return json({ error: "Email de contact invalide" }, 400);

      const { data: duplicatePartner } = await supabase
        .from("b2b_partners").select("id").eq("siret", siret).maybeSingle();
      if (duplicatePartner) {
        return json({ error: "Un partenaire B2B avec ce SIRET existe déjà" }, 409);
      }

      const { data: partner, error: partnerError } = await supabase
        .from("b2b_partners")
        .insert({
          company_name: companyName,
          siret,
          vat_number: p.vatNumber ? String(p.vatNumber).trim() : null,
          address: p.address ? String(p.address).trim() : null,
          postal_code: p.postalCode ? String(p.postalCode).trim() : (row.company_postal_code ?? null),
          city: p.city ? String(p.city).trim() : (row.company_city ?? null),
          contact_lastname: contactLastname || null,
          contact_firstname: contactFirstname || null,
          contact_phone: contactPhone || null,
          contact_email: contactEmail,
          is_active: true,
          construction_company: p.constructionCompany === true,
          created_by: staff.userId,
        })
        .select("id")
        .single();
      if (partnerError) throw partnerError;

      const createUserRes = await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/create-b2b-user`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
        },
        body: JSON.stringify({
          b2bPartnerId: partner.id,
          email: contactEmail,
          firstName: contactFirstname,
          lastName: contactLastname,
          phone: contactPhone,
          createdBy: staff.userId,
        }),
      });
      const createUserBody = await createUserRes.json().catch(() => ({}));
      if (!createUserRes.ok || createUserBody?.error) {
        await supabase.from("b2b_partners").delete().eq("id", partner.id);
        return json({ error: createUserBody?.error || "Impossible de créer l'accès partenaire" }, createUserRes.status || 500);
      }

      const { error: updateError } = await supabase
        .from("b2b_qualification_requests")
        .update({
          status: "approved",
          reviewed_by: staff.userId,
          reviewed_at: new Date().toISOString(),
          profile_token_hash: null,
          profile_token_expires_at: null,
        })
        .eq("id", row.id);
      if (updateError) throw updateError;

      return json({
        success: true,
        partnerId: partner.id,
        userId: createUserBody.userId,
        email: createUserBody.email,
        tempPassword: createUserBody.tempPassword,
      });
    }

    if (action === "reject") {
      const id = typeof body.id === "string" ? body.id : "";
      const reason = typeof body.reason === "string" ? body.reason.trim() : "";
      if (!id) return json({ error: "Identifiant de demande requis" }, 400);
      if (!reason) return json({ error: "Le motif de refus est requis" }, 400);
      const { data: rowData, error } = await supabase
        .from("b2b_qualification_requests").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      if (!rowData) return json({ error: "Demande introuvable" }, 404);
      const row = rowData as QualificationRow;
      if (["approved", "rejected"].includes(row.status)) {
        return json({ error: "Cette demande a déjà été traitée." }, 409);
      }
      await supabase
        .from("b2b_qualification_requests")
        .update({
          status: "rejected",
          reviewed_by: staff.userId,
          reviewed_at: new Date().toISOString(),
          rejection_reason: reason,
          profile_token_hash: null,
          profile_token_expires_at: null,
        })
        .eq("id", row.id);

      const rejectedEmail = buildB2bQualificationRejectedEmail({ firstName: row.first_name, reason });
      await sendResendEmail({ to: [row.email], subject: rejectedEmail.subject, html: rejectedEmail.html }).catch(() => {});
      return json({ success: true, status: "rejected" });
    }

    if (action === "resend-email") {
      const id = typeof body.id === "string" ? body.id : "";
      const reference = typeof body.reference === "string" ? body.reference.trim() : "";
      if (!id && !reference) return json({ error: "Identifiant ou référence requis" }, 400);
      const query = supabase.from("b2b_qualification_requests").select("*");
      const { data: rowData, error } = id
        ? await query.eq("id", id).maybeSingle()
        : await query.eq("reference", reference).maybeSingle();
      if (error) throw error;
      if (!rowData) return json({ error: "Demande introuvable" }, 404);
      const row = await expireIfStale(supabase, rowData as QualificationRow);
      if (!["code_verified", "expired"].includes(row.status)) {
        return json({ error: "La demande ne peut pas recevoir de nouvel email de vérification." }, 409);
      }
      const token = generateToken();
      const tokenHash = await hashSecret(token);
      const resendAt = addSeconds(RESEND_COOLDOWN_SECONDS);
      await supabase
        .from("b2b_qualification_requests")
        .update({
          status: row.status === "expired" ? "code_verified" : row.status,
          verify_token_hash: tokenHash,
          verify_token_expires_at: addHours(VERIFY_TOKEN_TTL_HOURS),
          email_resend_count: 1,
          email_resend_available_at: resendAt,
          email_status: "pending",
          email_error: null,
        })
        .eq("id", row.id);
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
    }

    return json({ error: "Action inconnue" }, 400);
  } catch (error) {
    const staffStatus = error instanceof Error && (error.message === "AUTH_REQUIRED" || error.message === "FORBIDDEN")
      ? staffErrorStatus(error).status
      : null;
    console.error("[b2b-qualification-admin] error:", error);
    return json(
      { error: error instanceof Error ? error.message : "Erreur interne" },
      staffStatus ?? 500,
    );
  }
});
