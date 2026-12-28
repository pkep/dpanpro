import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";

export interface B2bAuthContext {
  authUser: { id: string; email?: string | null };
  user: { id: string; email: string | null; role: string; is_active: boolean };
  partner: {
    id: string;
    company_name: string;
    contact_email: string | null;
    contact_firstname: string | null;
    contact_lastname: string | null;
    is_active: boolean;
    reset_email_enabled: boolean;
    user_id: string | null;
    is_test_account: boolean;
  };
}

export async function requireB2bPartner(
  req: Request,
  supabase: SupabaseClient,
): Promise<B2bAuthContext> {
  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!token) throw new Error("AUTH_REQUIRED");

  const { data: authData, error: authError } = await supabase.auth.getUser(token);
  if (authError || !authData.user) throw new Error("AUTH_REQUIRED");

  let { data: user } = await supabase
    .from("users")
    .select("id, email, role, is_active")
    .eq("auth_user_id", authData.user.id)
    .maybeSingle();

  if (!user && authData.user.email) {
    const { data: byEmail } = await supabase
      .from("users")
      .select("id, email, role, is_active")
      .eq("email", authData.user.email.toLowerCase())
      .maybeSingle();
    if (byEmail) {
      user = byEmail;
      await supabase.from("users").update({ auth_user_id: authData.user.id }).eq("id", byEmail.id);
    }
  }

  if (!user) throw new Error("USER_NOT_FOUND");
  if (user.role !== "b2b") throw new Error("FORBIDDEN");
  if (!user.is_active) throw new Error("FORBIDDEN");

  const { data: partner, error: partnerError } = await supabase
    .from("b2b_partners")
    .select("id, company_name, contact_email, contact_firstname, contact_lastname, is_active, reset_email_enabled, user_id, is_test_account")
    .eq("user_id", user.id)
    .maybeSingle();

  if (partnerError) throw partnerError;
  if (!partner) throw new Error("PARTNER_NOT_FOUND");

  return {
    authUser: { id: authData.user.id, email: authData.user.email },
    user,
    partner,
  };
}

export function authErrorStatus(error: unknown): { status: number; message: string } {
  const message = error instanceof Error ? error.message : String(error);
  if (message === "AUTH_REQUIRED" || message === "FORBIDDEN") return { status: 401, message: "Non autorisé" };
  if (message === "USER_NOT_FOUND" || message === "PARTNER_NOT_FOUND") {
    return { status: 403, message: "Compte partenaire B2B introuvable" };
  }
  return { status: 500, message: message || "Erreur interne" };
}
