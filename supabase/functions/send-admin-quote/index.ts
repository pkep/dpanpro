import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { requireStaff, staffErrorStatus } from "../_shared/admin-auth.ts";
import { sendResendEmail } from "../_shared/email-send.ts";
import { renderAdminQuotePdf } from "../_shared/pdf/admin-quote.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

function money(value: number): string {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(value);
}

const MAX_EXTRA_EMAILS = 3;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeExtraEmails(raw: unknown, clientEmail: string): { emails: string[]; error?: string } {
  if (!Array.isArray(raw)) return { emails: [] };
  const client = clientEmail.trim().toLowerCase();
  const result: string[] = [];
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const email = item.trim().toLowerCase();
    if (!email || email === client) continue;
    if (!EMAIL_PATTERN.test(email)) return { emails: [], error: `Adresse email supplémentaire invalide : ${item}` };
    if (!result.includes(email)) result.push(email);
  }
  if (result.length > MAX_EXTRA_EMAILS) {
    return { emails: [], error: `Maximum ${MAX_EXTRA_EMAILS} destinataires supplémentaires` };
  }
  return { emails: result };
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    await requireStaff(req, supabase);
    const body = await req.json();
    const quoteId = String(body.quoteId || "").trim();
    if (!quoteId) return json({ error: "quoteId requis" }, 400);

    const { data: quote, error } = await supabase
      .from("quotes")
      .select("*")
      .eq("id", quoteId)
      .maybeSingle();
    if (error) throw error;
    if (!quote) return json({ error: "Devis introuvable" }, 404);
    if (quote.status === "promoted" || quote.status === "cancelled") {
      return json({ error: "Envoi impossible pour un devis promu ou annulé" }, 409);
    }
    const to = String(quote.client_email || "").trim();
    if (!to) return json({ error: "Aucun email client renseigné sur le devis" }, 400);
    const normalizedExtras = normalizeExtraEmails(quote.extra_emails, to);
    if (normalizedExtras.error) return json({ error: normalizedExtras.error }, 400);

    const clientName = [quote.client_first_name, quote.client_last_name]
      .filter(Boolean).join(" ").trim() || quote.company_name || "Madame, Monsieur";
    const validUntil = quote.valid_until
      ? new Date(`${quote.valid_until}T00:00:00Z`).toLocaleDateString("fr-FR")
      : "";
    const html = `<!DOCTYPE html><html lang="fr"><body style="font-family:Arial,sans-serif;color:#0b2e26;background:#f4f5f4;padding:24px;">
      <div style="max-width:600px;margin:0 auto;background:#fff;border-radius:12px;padding:28px;">
        <h2 style="margin:0 0 16px;">Votre devis Dépan.Pro</h2>
        <p>Bonjour ${clientName},</p>
        <p>Veuillez trouver ci-joint votre devis <strong>${quote.reference}</strong>
        pour la prestation : <strong>${quote.title}</strong>.</p>
        <p>Date de validité : <strong>${validUntil}</strong> — Montant TTC :
        <strong>${money(Number(quote.total_ttc || 0))}</strong>.</p>
        <div style="background:#ecfdf5;border-left:4px solid #059669;padding:16px;border-radius:4px;margin:20px 0;">
          <p style="margin:0;">Pour accepter ce devis, répondez directement à cet email ou contactez votre
          interlocuteur Dépan.Pro. Le PDF joint contient l'ensemble des mentions légales et conditions de paiement.</p>
        </div>
        <p style="font-size:12px;color:#6b7280;">Dépan.Pro — SAS au capital de 1 000 € — 7 place du 11 Novembre 1918,
        93000 Bobigny — 992 525 576 R.C.S. Bobigny — SIRET 992 525 576 00037 — TVA FR41 992 525 576 —
        01 84 60 86 30 — contact@depan.pro — https://depan.pro<br/>
        Assurance RC Pro : BPCE — contrat n° 175176409 Q 001 — couverture Île-de-France.</p>
      </div>
    </body></html>`;

    const pdf = await renderAdminQuotePdf(supabase, quoteId);
    const sent = await sendResendEmail({
      to: [to],
      cc: normalizedExtras.emails,
      subject: `Votre devis Dépan.Pro ${quote.reference}`,
      html,
      replyTo: Deno.env.get("CONTACT_EMAIL") || "contact@depan.pro",
      attachments: [{ filename: pdf.filename, content: pdf.pdfBase64 }],
    });
    if (!sent.ok) return json({ error: sent.error || "Envoi de l'email impossible" }, 502);

    const now = new Date().toISOString();
    const status = quote.status === "draft" ? "sent" : quote.status;
    const { error: updateError } = await supabase
      .from("quotes")
      .update({ status, sent_at: now, updated_at: now })
      .eq("id", quoteId);
    if (updateError) throw updateError;
    return json({ success: true, sentAt: now, status });
  } catch (error) {
    const mapped = staffErrorStatus(error);
    if (mapped.status >= 500) console.error("send-admin-quote error:", error);
    return json({ error: mapped.message }, mapped.status);
  }
});
