import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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
  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { data } = await supabase
      .from("site_settings")
      .select("setting_key, setting_value")
      .in("setting_key", ["b2b_demo_calendly_enabled", "b2b_demo_calendly_url"]);
    const map = new Map((data ?? []).map((s) => [s.setting_key, s.setting_value]));
    const url = map.get("b2b_demo_calendly_url") || null;
    const enabled = String(map.get("b2b_demo_calendly_enabled") ?? "false") === "true" && Boolean(url);
    return json({ enabled, calendlyUrl: enabled ? url : null });
  } catch (error) {
    console.error("b2b-demo-config error:", error);
    return json({ enabled: false, calendlyUrl: null });
  }
});
