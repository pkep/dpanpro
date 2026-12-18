import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { verifyPassword } from "../_shared/password.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

async function findAuthUserByEmail(admin: any, email: string): Promise<string | null> {
  const { data, error } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (error) throw error;
  const found = (data?.users ?? []).find(
    (u: { email?: string | null }) => (u.email ?? "").toLowerCase() === email.toLowerCase(),
  );
  return found?.id ?? null;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const { email: rawEmail, password } = await req.json();
    if (!rawEmail || !password) {
      return new Response(JSON.stringify({ success: false, error: "Email et mot de passe requis" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const email = String(rawEmail).trim().toLowerCase();
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")
      ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY")
      ?? Deno.env.get("VITE_SUPABASE_PUBLISHABLE_KEY");
    if (!anonKey) throw new Error("Clé publique Supabase manquante côté Edge Function");

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const authClient = createClient(supabaseUrl, anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: user, error } = await admin
      .from("users")
      .select("*")
      .eq("email", email)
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

    let authUserId: string | null = user.auth_user_id ?? null;
    if (authUserId) {
      const { error: updateError } = await admin.auth.admin.updateUserById(authUserId, {
        password: String(password),
        email_confirm: true,
      });
      if (updateError) throw updateError;
    } else {
      const { data: created, error: createError } = await admin.auth.admin.createUser({
        email,
        password: String(password),
        email_confirm: true,
      });
      if (createError) {
        authUserId = await findAuthUserByEmail(admin, email);
        if (!authUserId) throw createError;
        const { error: updateError } = await admin.auth.admin.updateUserById(authUserId, {
          password: String(password),
          email_confirm: true,
        });
        if (updateError) throw updateError;
      } else {
        authUserId = created.user?.id ?? null;
        if (!authUserId) throw new Error("Création du compte Auth impossible");
      }
      const { error: linkError } = await admin
        .from("users")
        .update({ auth_user_id: authUserId })
        .eq("id", user.id);
      if (linkError) throw linkError;
    }

    const { data: signInData, error: signInError } = await authClient.auth.signInWithPassword({
      email,
      password: String(password),
    });
    if (signInError || !signInData.session) throw signInError ?? new Error("Session Supabase introuvable");

    const now = new Date().toISOString();
    await admin.from("users").update({ last_login_at: now, last_seen_at: now }).eq("id", user.id);

    const { password_hash: _passwordHash, auth_user_id: _authUserId, ...profile } = user;
    return new Response(JSON.stringify({
      success: true,
      accessToken: signInData.session.access_token,
      refreshToken: signInData.session.refresh_token,
      user: { ...profile, auth_user_id: authUserId },
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("auth-login error:", error);
    return new Response(JSON.stringify({ success: false, error: "Erreur de connexion" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
