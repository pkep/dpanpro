import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  addHours,
  generateToken,
  hashSecret,
  isPast,
  PROFILE_TOKEN_TTL_HOURS,
  type QualificationRow,
} from "../_shared/b2b-qualification.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const body = await req.json();
    const token = typeof body.token === "string" ? body.token.trim() : "";
    if (!token) return json({ error: "Lien invalide" }, 400);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const tokenHash = await hashSecret(token);
    const { data: rowData, error } = await supabase
      .from("b2b_qualification_requests")
      .select("*")
      .eq("verify_token_hash", tokenHash)
      .maybeSingle();
    if (error) throw error;
    if (!rowData) return json({ error: "Lien invalide ou déjà utilisé" }, 400);
    const row = rowData as QualificationRow;
    if (isPast(row.verify_token_expires_at)) {
      return json({ error: "Ce lien a expiré. Demandez un nouvel email de vérification." }, 400);
    }
    if (row.status !== "code_verified") {
      return json({ error: "Ce lien a déjà été utilisé ou la demande n'est plus active." }, 409);
    }

    const profileToken = generateToken();
    const profileHash = await hashSecret(profileToken);
    const now = new Date().toISOString();
    const { error: updateError } = await supabase
      .from("b2b_qualification_requests")
      .update({
        status: "email_verified",
        verified_at: now,
        verify_token_hash: null,
        verify_token_expires_at: null,
        profile_token_hash: profileHash,
        profile_token_expires_at: addHours(PROFILE_TOKEN_TTL_HOURS),
      })
      .eq("id", row.id);
    if (updateError) throw updateError;

    return json({
      success: true,
      verified: true,
      reference: row.reference,
      profileToken,
    });
  } catch (error) {
    console.error("[verify-b2b-qualification-link] error:", error);
    return json({ error: error instanceof Error ? error.message : "Erreur interne" }, 500);
  }
});
