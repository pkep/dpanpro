import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { hashPassword, verifyPassword } from "../_shared/password.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
    if (!token) {
      return new Response(JSON.stringify({ error: "Authentification requise" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: authData, error: authError } = await supabase.auth.getUser(token);
    if (authError || !authData.user) {
      return new Response(JSON.stringify({ error: "Session invalide" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    let { data: user } = await supabase
      .from("users")
      .select("id, password_hash")
      .eq("auth_user_id", authData.user.id)
      .maybeSingle();
    if (!user && authData.user.email) {
      const { data: byEmail } = await supabase
        .from("users")
        .select("id, password_hash")
        .eq("email", authData.user.email.toLowerCase())
        .maybeSingle();
      if (byEmail) {
        user = byEmail;
        await supabase.from("users").update({ auth_user_id: authData.user.id }).eq("id", byEmail.id);
      }
    }
    if (!user) throw new Error("Utilisateur introuvable");

    if (body.action === "change") {
      const valid = await verifyPassword(String(body.currentPassword || ""), String(user.password_hash || ""));
      if (!valid) {
        return new Response(JSON.stringify({ error: "Mot de passe actuel incorrect" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    const newPassword = String(body.newPassword || "");
    if (newPassword.length < 6) {
      return new Response(JSON.stringify({ error: "Mot de passe trop court" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const passwordHash = await hashPassword(newPassword);
    const { error: updateError } = await supabase
      .from("users")
      .update({ password_hash: passwordHash, must_change_password: false })
      .eq("id", user.id);
    if (updateError) throw updateError;
    const { error: authUpdateError } = await supabase.auth.admin.updateUserById(authData.user.id, {
      password: newPassword,
    });
    if (authUpdateError) {
      await supabase.from("users").update({ password_hash: user.password_hash }).eq("id", user.id);
      throw authUpdateError;
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("auth-password error:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Erreur" }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
