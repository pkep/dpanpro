import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { requireStaff, staffErrorStatus } from "../_shared/admin-auth.ts";
import { renderAdminQuotePdf } from "../_shared/pdf/admin-quote.ts";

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
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    await requireStaff(req, supabase);
    const body = await req.json();
    const quoteId = String(body.quoteId || "").trim();
    if (!quoteId) return json({ error: "quoteId requis" }, 400);
    const pdf = await renderAdminQuotePdf(supabase, quoteId);
    return json(pdf);
  } catch (error) {
    const mapped = staffErrorStatus(error);
    if (mapped.status >= 500) console.error("admin-quote-pdf error:", error);
    return json({ error: mapped.message }, mapped.status);
  }
});
