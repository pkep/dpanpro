import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { authErrorStatus, requireB2bPartner } from "../_shared/b2b-auth.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const CATEGORIES = new Set([
  "locksmith", "plumbing", "electricity", "glazing", "heating", "aircon", "other",
]);
const PRIORITIES = new Set(["low", "normal", "high", "urgent"]);

function clean(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function toNumberOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object") {
    const err = error as { message?: string; code?: string; details?: string };
    const parts = [err.message, err.details, err.code ? `[${err.code}]` : ""].filter(Boolean);
    if (parts.length) return parts.join(" ");
  }
  return typeof error === "string" && error ? error : "Erreur interne";
}

function generateTestReference(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase();
  return `TEST-${year}-${suffix}`;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  try {
    const { partner, user } = await requireB2bPartner(req, supabase);
    if (!partner.is_test_account) {
      return json({ error: "Ce compte n'est pas un compte de test" }, 403);
    }

    const body = await req.json().catch(() => ({}));
    const category = clean(body.category);
    const address = clean(body.address);
    const city = clean(body.city);
    const postalCode = clean(body.postalCode);
    const clientFirstName = clean(body.clientFirstName);
    const clientLastName = clean(body.clientLastName);
    const clientPhone = clean(body.clientPhone);
    const description = clean(body.description) || null;
    const clientEmail = clean(body.clientEmail) || null;
    const b2bOrderReference = clean(body.b2bOrderReference) || null;
    const b2bSiteId = clean(body.b2bSiteId) || null;
    const priorityInput = clean(body.priority) || "normal";
    const priority = PRIORITIES.has(priorityInput) ? priorityInput : "normal";
    const scheduledAt = clean(body.scheduledAt) || null;
    const photos = Array.isArray(body.photos) ? body.photos.map((p: unknown) => String(p)).filter(Boolean) : [];
    const questionnaireAnswers = Array.isArray(body.questionnaireAnswers)
      ? body.questionnaireAnswers.map((p: unknown) => String(p)).filter(Boolean)
      : [];
    const prixMin = toNumberOrNull(body.prixMin);
    const prixMax = toNumberOrNull(body.prixMax);

    if (!CATEGORIES.has(category)) return json({ error: "Catégorie invalide" }, 400);
    if (!address || !city || !postalCode) return json({ error: "Adresse complète requise" }, 400);
    if (!clientFirstName || !clientLastName) return json({ error: "Prénom et nom du bénéficiaire requis" }, 400);
    if (clientPhone.replace(/\D/g, "").length < 10) return json({ error: "Numéro de téléphone invalide" }, 400);
    if (scheduledAt && Number.isNaN(new Date(scheduledAt).getTime())) {
      return json({ error: "Date planifiée invalide" }, 400);
    }

    let siteName: string | null = null;
    if (b2bSiteId) {
      const { data: site, error: siteError } = await supabase
        .from("b2b_sites")
        .select("id, name, partner_id")
        .eq("id", b2bSiteId)
        .maybeSingle();
      if (siteError) throw siteError;
      if (!site || site.partner_id !== partner.id) {
        return json({ error: "Site géré invalide pour ce partenaire" }, 400);
      }
      siteName = String(site.name ?? "");
    }

    const reference = generateTestReference();
    const title = `${category} - ${address} - ${postalCode}`;
    const payload = {
      category, description, address, city, postalCode,
      priority, clientFirstName, clientLastName, clientPhone, clientEmail,
      b2bOrderReference, b2bSiteId, b2bSiteName: siteName,
      scheduledAt, photos, questionnaireAnswers, prixMin, prixMax,
    };
    const { data: inserted, error: insertError } = await supabase
      .from("b2b_test_interventions")
      .insert({
        reference,
        partner_id: partner.id,
        created_by: user.id,
        category,
        title,
        description,
        address,
        postal_code: postalCode,
        city,
        client_first_name: clientFirstName,
        client_last_name: clientLastName,
        client_phone: clientPhone,
        client_email: clientEmail,
        b2b_order_reference: b2bOrderReference,
        b2b_site_id: b2bSiteId,
        b2b_site_name: siteName,
        priority,
        scheduled_at: scheduledAt,
        photos,
        questionnaire_answers: questionnaireAnswers,
        prix_min: prixMin,
        prix_max: prixMax,
        payload,
      })
      .select("id, reference, created_at")
      .single();
    if (insertError) throw insertError;

    return json({
      success: true,
      id: inserted.id,
      reference: inserted.reference,
      createdAt: inserted.created_at,
    });
  } catch (error) {
    const mapped = authErrorStatus(error);
    if (mapped.status >= 500) console.error("[submit-b2b-test-intervention] error:", error);
    return json({ error: errorMessage(error) }, mapped.status >= 500 ? 500 : mapped.status);
  }
});
