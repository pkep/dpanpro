import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { requireStaff, staffErrorStatus } from "../_shared/admin-auth.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object") {
    const err = error as { message?: string; code?: string };
    return [err.message, err.code ? `[${err.code}]` : ""].filter(Boolean).join(" ") || "Erreur interne";
  }
  return typeof error === "string" && error ? error : "Erreur interne";
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST" && req.method !== "DELETE") return json({ error: "Method not allowed" }, 405);

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  try {
    await requireStaff(req, supabase);
    const body = await req.json().catch(() => ({}));
    const id = typeof body.id === "string" ? body.id.trim() : "";
    if (!id) return json({ error: "id requis" }, 400);

    const { data: row, error: fetchError } = await supabase
      .from("b2b_test_interventions")
      .select("id, photos")
      .eq("id", id)
      .maybeSingle();
    if (fetchError) throw fetchError;
    if (!row) return json({ error: "Intervention de test introuvable" }, 404);

    const { error: deleteError } = await supabase
      .from("b2b_test_interventions")
      .delete()
      .eq("id", id);
    if (deleteError) throw deleteError;

    // Nettoyage best-effort des photos stockées sous le dossier b2b-test/
    try {
      const paths = ((row.photos ?? []) as unknown[])
        .map((value) => {
          if (typeof value !== "string") return null;
          const marker = "/object/public/interventions/";
          const idx = value.indexOf(marker);
          if (idx === -1) return null;
          const path = decodeURIComponent(value.slice(idx + marker.length).split("?")[0]);
          return path.startsWith("b2b-test/") ? path : null;
        })
        .filter((p): p is string => Boolean(p));
      if (paths.length > 0) {
        await supabase.storage.from("interventions").remove(paths);
      }
    } catch (cleanupError) {
      console.warn("[delete-b2b-test-intervention] cleanup photos failed:", cleanupError);
    }

    return json({ success: true, id });
  } catch (error) {
    const message = errorMessage(error);
    const staffStatus = error instanceof Error && (error.message === "AUTH_REQUIRED" || error.message === "FORBIDDEN")
      ? staffErrorStatus(error).status
      : null;
    console.error("[delete-b2b-test-intervention] error:", error);
    return json({ error: message }, staffStatus ?? 500);
  }
});
