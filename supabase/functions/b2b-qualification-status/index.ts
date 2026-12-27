import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  expireIfStale,
  hashSecret,
  mapPublicStatus,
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
  if (req.method !== "POST" && req.method !== "GET") return json({ error: "Method not allowed" }, 405);
  try {
    const payload = req.method === "GET"
      ? Object.fromEntries(new URL(req.url).searchParams.entries())
      : await req.json();
    const reference = typeof payload.reference === "string" ? payload.reference.trim() : "";
    const token = typeof payload.token === "string" ? payload.token.trim() : "";
    if (!reference) return json({ error: "Référence requise" }, 400);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { data: rowData, error } = await supabase
      .from("b2b_qualification_requests").select("*").eq("reference", reference).maybeSingle();
    if (error) throw error;
    if (!rowData) return json({ error: "Demande introuvable" }, 404);
    const row = await expireIfStale(supabase, rowData as QualificationRow);

    if (token) {
      const expected = row.profile_token_hash;
      const candidate = await hashSecret(token);
      if (!expected || candidate !== expected) {
        return json({ error: "Accès invalide ou expiré" }, 403);
      }
    }
    return json({ success: true, ...mapPublicStatus(row) });
  } catch (error) {
    console.error("[b2b-qualification-status] error:", error);
    return json({ error: error instanceof Error ? error.message : "Erreur interne" }, 500);
  }
});
