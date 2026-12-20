import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { authErrorStatus, requireB2bPartner } from "../_shared/b2b-auth.ts";
import { sendResendEmail } from "../_shared/email-send.ts";
import { buildB2bEmailChangeCodeEmail } from "../_shared/email-templates/b2b-public.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

async function sha256Hex(value: string): Promise<string> {
  const digest = new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
  );
  return Array.from(digest).map((b) => b.toString(16).padStart(2, "0")).join("");
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { partner } = await requireB2bPartner(req, supabase);
    const body = await req.json();
    const action = String(body.action || "");

    if (action === "get") {
      return json({
        contactEmail: partner.contact_email,
        resetEmailEnabled: partner.reset_email_enabled !== false,
      });
    }

    if (action === "toggle-reset-email") {
      const enabled = body.enabled === true || body.enabled === "true";
      const { error } = await supabase
        .from("b2b_partners")
        .update({ reset_email_enabled: enabled })
        .eq("id", partner.id);
      if (error) throw error;
      return json({ resetEmailEnabled: enabled });
    }

    if (action === "request-email-change") {
      const newEmail = String(body.newEmail || "").trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
        return json({ error: "Adresse email invalide" }, 400);
      }
      if (newEmail === (partner.contact_email || "").trim().toLowerCase()) {
        return json({ error: "Cette adresse est déjà l'adresse actuelle" }, 400);
      }

      await supabase
        .from("b2b_email_change_requests")
        .delete()
        .eq("partner_id", partner.id)
        .is("confirmed_at", null);

      const code = String(Math.floor(100000 + Math.random() * 900000));
      const codeHash = await sha256Hex(code);
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
      const { error: insertError } = await supabase
        .from("b2b_email_change_requests")
        .insert({
          partner_id: partner.id,
          user_id: partner.user_id ?? null,
          new_email: newEmail,
          code_hash: codeHash,
          expires_at: expiresAt,
        });
      if (insertError) throw insertError;

      const firstName = partner.contact_firstname || partner.company_name || "Madame, Monsieur";
      const email = buildB2bEmailChangeCodeEmail({ firstName, code, newEmail });
      const sent = await sendResendEmail({ to: [newEmail], subject: email.subject, html: email.html });
      if (!sent.ok) {
        await supabase
          .from("b2b_email_change_requests")
          .delete()
          .eq("partner_id", partner.id)
          .is("confirmed_at", null);
        return json({ error: sent.error || "Envoi de l'email impossible" }, 502);
      }
      return json({ sent: true, expiresAt });
    }

    if (action === "confirm-email-change") {
      const code = String(body.code || "").trim();
      if (!/^\d{6}$/.test(code)) return json({ error: "Code invalide" }, 400);

      const { data: request, error: requestError } = await supabase
        .from("b2b_email_change_requests")
        .select("id, new_email, code_hash, expires_at")
        .eq("partner_id", partner.id)
        .is("confirmed_at", null)
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (requestError) throw requestError;
      if (!request) return json({ error: "Aucune demande valide ou code expiré" }, 400);

      const hash = await sha256Hex(code);
      if (hash !== request.code_hash) return json({ error: "Code de vérification incorrect" }, 400);

      const { error: updatePartnerError } = await supabase
        .from("b2b_partners")
        .update({ contact_email: request.new_email })
        .eq("id", partner.id);
      if (updatePartnerError) throw updatePartnerError;

      await supabase
        .from("b2b_email_change_requests")
        .update({ confirmed_at: new Date().toISOString() })
        .eq("id", request.id);

      return json({ contactEmail: request.new_email });
    }

    return json({ error: "Action inconnue" }, 400);
  } catch (error) {
    const mapped = authErrorStatus(error);
    if (mapped.status >= 500) console.error("b2b-security error:", error);
    return json({ error: mapped.message }, mapped.status);
  }
});
