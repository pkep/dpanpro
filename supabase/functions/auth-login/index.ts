import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { verifyPassword } from "../_shared/password.ts";
import { signJwt } from "../_shared/jwt.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const { email, password } = await req.json();
    if (!email || !password) {
      return new Response(JSON.stringify({ success: false, error: "Email et mot de passe requis" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { data: user, error } = await supabase
      .from("users")
      .select("*")
      .eq("email", String(email).trim().toLowerCase())
      .maybeSingle();
    if (error) throw error;
    if (!user) {
      return new Response(JSON.stringify({ success: false, error: "Email ou mot de passe incorrect" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const valid = await verifyPassword(String(password), String(user.password_hash || ""));
    if (!valid) {
      return new Response(JSON.stringify({ success: false, error: "Email ou mot de passe incorrect" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!user.is_active) {
      if (user.role === "client") {
        return new Response(JSON.stringify({
          success: false,
          error: "Veuillez confirmer votre adresse email avant de vous connecter. Vérifiez votre boîte de réception.",
          requiresEmailVerification: true,
        }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      return new Response(JSON.stringify({ success: false, error: "Compte désactivé. Contactez le support." }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const now = Math.floor(Date.now() / 1000);
    const accessToken = await signJwt(
      {
        sub: user.id,
        role: "authenticated",
        aud: "authenticated",
        iat: now,
        exp: now + 3600,
        email: user.email,
        app_role: user.role,
      },
      Deno.env.get("SUPABASE_JWT_SECRET")!,
    );

    await supabase.from("users").update({ last_login_at: new Date().toISOString(), last_seen_at: new Date().toISOString() }).eq("id", user.id);

    const { password_hash: _passwordHash, ...profile } = user;
    return new Response(JSON.stringify({ success: true, accessToken, user: profile }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("auth-login error:", error);
    return new Response(JSON.stringify({ success: false, error: "Erreur de connexion" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
