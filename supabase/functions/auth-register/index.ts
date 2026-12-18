import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { hashPassword } from "../_shared/password.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const credentials = await req.json();
    if (!credentials.email || !credentials.password || !credentials.firstName || !credentials.lastName) {
      return new Response(JSON.stringify({ success: false, error: "Champs requis manquants" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const email = String(credentials.email).trim().toLowerCase();
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: existing } = await supabase.from("users").select("id").eq("email", email).maybeSingle();
    if (existing) {
      return new Response(JSON.stringify({ success: false, error: "Cette adresse email existe déjà !" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const passwordHash = await hashPassword(String(credentials.password));
    const { data: user, error } = await supabase.from("users").insert({
      email,
      password_hash: passwordHash,
      first_name: credentials.firstName,
      last_name: credentials.lastName,
      phone: credentials.phone || null,
      role: "client",
      is_active: false,
      is_company: credentials.isCompany || false,
      company_name: credentials.companyName || null,
      company_address: credentials.companyAddress || null,
      siren: credentials.siren || null,
      vat_number: credentials.vatNumber || null,
    }).select("*").single();
    if (error) throw error;

    let authUserId: string | null = null;
    const { data: created, error: createError } = await supabase.auth.admin.createUser({
      email,
      password: String(credentials.password),
      email_confirm: false,
    });
    if (!createError && created.user) {
      authUserId = created.user.id;
    } else {
      const { data: list } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
      authUserId = (list?.users ?? []).find((u: { email?: string | null }) => (u.email ?? "").toLowerCase() === email)?.id ?? null;
    }
    if (authUserId) {
      await supabase.from("users").update({ auth_user_id: authUserId }).eq("id", user.id);
    }

    await supabase.from("user_roles").insert({ user_id: user.id, role: "client" }).then(() => {});
    try {
      await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/send-verification-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}` },
        body: JSON.stringify({ userId: user.id, email: user.email, firstName: user.first_name }),
      });
    } catch (e) { console.error("send-verification-email failed", e); }
    const { password_hash: _hash, auth_user_id: _authUserId, ...profile } = user;
    return new Response(JSON.stringify({ success: true, user: profile, requiresEmailVerification: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("auth-register error:", error);
    return new Response(JSON.stringify({ success: false, error: "Erreur lors de l'inscription" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
