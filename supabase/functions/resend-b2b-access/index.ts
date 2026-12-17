import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { hashPassword } from "../_shared/password.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const COOLDOWN_SECONDS = 120;

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const { b2bPartnerId } = await req.json();
    if (!b2bPartnerId) {
      return new Response(JSON.stringify({ error: "b2bPartnerId requis" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    const { data: partner, error: partnerError } = await supabase
      .from("b2b_partners")
      .select("id, company_name, contact_firstname, user_id, last_access_resend_at")
      .eq("id", b2bPartnerId)
      .maybeSingle();
    if (partnerError) throw partnerError;
    if (!partner) {
      return new Response(JSON.stringify({ error: "Partenaire B2B introuvable" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!partner.user_id) {
      return new Response(JSON.stringify({ error: "Ce partenaire n'a pas encore de compte de connexion" }), {
        status: 409,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: user, error: userError } = await supabase
      .from("users")
      .select("id, email, first_name, last_name, role, is_active, must_change_password, password_hash")
      .eq("id", partner.user_id)
      .maybeSingle();
    if (userError) throw userError;
    if (!user) {
      return new Response(JSON.stringify({ error: "Compte de connexion lié introuvable" }), {
        status: 409,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (user.role !== "b2b") {
      return new Response(JSON.stringify({ error: "Le compte lié n'est pas un compte partenaire B2B" }), {
        status: 409,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!user.is_active) {
      return new Response(JSON.stringify({ error: "Ce compte est désactivé" }), {
        status: 409,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (partner.last_access_resend_at) {
      const nextAllowed = new Date(partner.last_access_resend_at).getTime() + COOLDOWN_SECONDS * 1000;
      const now = Date.now();
      if (now < nextAllowed) {
        const retryAfterSeconds = Math.max(1, Math.ceil((nextAllowed - now) / 1000));
        return new Response(
          JSON.stringify({
            error: `Veuillez patienter ${retryAfterSeconds} s avant un nouveau renvoi.`,
            retryAfterSeconds,
          }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
    }

    const tempPassword = crypto.randomUUID().slice(0, 12);
    const passwordHash = await hashPassword(tempPassword);
    const previousResendAt = partner.last_access_resend_at ?? null;

    const { error: updateUserError } = await supabase
      .from("users")
      .update({ password_hash: passwordHash, must_change_password: true })
      .eq("id", user.id);
    if (updateUserError) throw updateUserError;

    const { error: updatePartnerError } = await supabase
      .from("b2b_partners")
      .update({ last_access_resend_at: new Date().toISOString() })
      .eq("id", partner.id);
    if (updatePartnerError) {
      await supabase.from("users").update({
        password_hash: user.password_hash,
        must_change_password: user.must_change_password,
      }).eq("id", user.id);
      throw updatePartnerError;
    }

    const emailResponse = await fetch(`${supabaseUrl}/functions/v1/send-b2b-access-email`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${serviceKey}`,
      },
      body: JSON.stringify({
        email: user.email,
        firstName: user.first_name || partner.company_name || "Partenaire",
        tempPassword,
        mode: "reminder",
      }),
    });
    if (!emailResponse.ok) {
      await supabase.from("users").update({
        password_hash: user.password_hash,
        must_change_password: user.must_change_password,
      }).eq("id", user.id);
      await supabase.from("b2b_partners")
        .update({ last_access_resend_at: previousResendAt })
        .eq("id", partner.id);
      throw new Error(`Email non envoyé (${emailResponse.status})`);
    }

    return new Response(JSON.stringify({ success: true, email: user.email }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("resend-b2b-access error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Erreur interne du serveur" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
