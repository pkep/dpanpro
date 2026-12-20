import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getCalendlyAvailableSlots } from "../_shared/calendly-api.ts";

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
    const map = new Map((data ?? []).map((row) => [row.setting_key, row.setting_value]));
    const enabled = String(map.get("b2b_demo_calendly_enabled") ?? "false") === "true";
    const url = enabled ? (map.get("b2b_demo_calendly_url") || null) : null;
    if (!enabled || !url) {
      return json({ enabled: false, eventTypeName: null, durationMinutes: 60, slots: [] });
    }

    const { eventType, slots } = await getCalendlyAvailableSlots(url, 14);
    return json({
      enabled: true,
      eventTypeName: eventType.name ?? "Démonstration Dépan.Pro",
      durationMinutes: Number(eventType.duration ?? 60),
      slots,
    });
  } catch (error) {
    console.error("b2b-demo-availability error:", error);
    return json({ error: error instanceof Error ? error.message : "Erreur disponibilités" }, 502);
  }
});
