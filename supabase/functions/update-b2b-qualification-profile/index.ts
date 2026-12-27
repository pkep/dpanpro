import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  ACTIVITY_TYPE_LABELS,
  addHours,
  expireIfStale,
  hashSecret,
  isPast,
  MANAGED_SITES_LABELS,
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
  if (req.method !== "POST" && req.method !== "PATCH") return json({ error: "Method not allowed" }, 405);
  try {
    const body = await req.json();
    const profileToken = typeof body.profileToken === "string" ? body.profileToken.trim() : "";
    const activityType = typeof body.activityType === "string" ? body.activityType.trim() : "";
    const managedSitesCount = typeof body.managedSitesCount === "string" ? body.managedSitesCount.trim() : "";
    if (!profileToken) return json({ error: "Session invalide" }, 401);
    if (!Object.prototype.hasOwnProperty.call(ACTIVITY_TYPE_LABELS, activityType)) {
      return json({ error: "Type d'activité invalide" }, 400);
    }
    if (!Object.prototype.hasOwnProperty.call(MANAGED_SITES_LABELS, managedSitesCount)) {
      return json({ error: "Nombre de sites invalide" }, 400);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const tokenHash = await hashSecret(profileToken);
    const { data: rowData, error } = await supabase
      .from("b2b_qualification_requests")
      .select("*")
      .eq("profile_token_hash", tokenHash)
      .maybeSingle();
    if (error) throw error;
    if (!rowData) return json({ error: "Session expirée ou invalide" }, 401);
    const row = await expireIfStale(supabase, rowData as QualificationRow);
    if (isPast(row.profile_token_expires_at)) {
      return json({ error: "Session expirée" }, 401);
    }
    if (row.status !== "pending_review") {
      return json({ error: "La demande n'est plus modifiable." }, 409);
    }
    const { error: updateError } = await supabase
      .from("b2b_qualification_requests")
      .update({
        activity_type: activityType,
        managed_sites_count: managedSitesCount,
        profile_token_expires_at: addHours(PROFILE_TOKEN_TTL_HOURS),
      })
      .eq("id", row.id);
    if (updateError) throw updateError;
    return json({ success: true, status: "pending_review" });
  } catch (error) {
    console.error("[update-b2b-qualification-profile] error:", error);
    return json({ error: error instanceof Error ? error.message : "Erreur interne" }, 500);
  }
});
