import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const body = await req.json();
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    if (body.action === "verify-email") {
      const token = String(body.token || "");
      const { data: tokenData, error } = await supabase
        .from("email_verification_tokens")
        .select("id, user_id, expires_at, used_at")
        .eq("token", token)
        .maybeSingle();
      if (error) throw error;
      if (!tokenData || tokenData.used_at) throw new Error("Token invalide ou déjà utilisé");
      if (new Date(tokenData.expires_at) < new Date()) throw new Error("Token expiré");
      const { data: userRow, error: userError } = await supabase
        .from("users")
        .update({ is_active: true })
        .eq("id", tokenData.user_id)
        .select("auth_user_id")
        .maybeSingle();
      if (userError) throw userError;
      if (userRow?.auth_user_id) {
        await supabase.auth.admin.updateUserById(userRow.auth_user_id, { email_confirm: true });
      }
      const { error: tokenError } = await supabase.from("email_verification_tokens").update({ used_at: new Date().toISOString() }).eq("id", tokenData.id);
      if (tokenError) throw tokenError;
      return new Response(JSON.stringify({ success: true }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (body.action === "resend-verification") {
      const email = String(body.email || "").trim().toLowerCase();
      const { data: user, error } = await supabase
        .from("users")
        .select("id, email, first_name")
        .eq("email", email)
        .maybeSingle();
      if (error) throw error;
      if (!user) throw new Error("Utilisateur introuvable");
      const response = await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/send-verification-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}` },
        body: JSON.stringify({ userId: user.id, email: user.email, firstName: user.first_name }),
      });
      if (!response.ok) throw new Error(`Email non envoyé (${response.status})`);
      return new Response(JSON.stringify({ success: true }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ error: "Action inconnue" }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("auth-account error:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Erreur" }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
