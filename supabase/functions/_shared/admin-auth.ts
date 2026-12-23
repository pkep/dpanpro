import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";

export interface StaffContext {
  authUserId: string;
  userId: string;
  email: string | null;
  role: 'admin' | 'manager';
}

export async function requireStaff(req: Request, supabase: SupabaseClient): Promise<StaffContext> {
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
  if (!user || user.is_active === false || (user.role !== "admin" && user.role !== "manager")) {
    throw new Error("FORBIDDEN");
  }
  return {
    authUserId: authData.user.id,
    userId: user.id,
    email: user.email ?? authData.user.email ?? null,
    role: user.role as "admin" | "manager",
  };
}

export function staffErrorStatus(error: unknown): { status: number; message: string } {
  const message = error instanceof Error ? error.message : String(error);
  if (message === "AUTH_REQUIRED") return { status: 401, message: "Authentification requise" };
  if (message === "FORBIDDEN") return { status: 403, message: "Accès réservé aux administrateurs/managers" };
  return { status: 500, message: message || "Erreur interne" };
}
