import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { buildInsuranceRenewalReminderEmail } from "../_shared/email-templates/insurance-renewal-reminder.ts";
import {
  insuranceStatus,
  parseDateOnly,
  postExpiryMilestone,
  preExpiryMilestone,
  todayDateOnly,
} from "../_shared/insurance-expiry.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));
const fromEmail = Deno.env.get("RESEND_FROM_EMAIL") || "noreply@depan-pro.com";

function displayDate(value: string): string {
  return value.split("-").reverse().join("/");
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const { technicianIds } = await req.json();
    if (!Array.isArray(technicianIds) || technicianIds.length === 0) {
      return new Response(JSON.stringify({ error: "technicianIds requis" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { data: users, error } = await supabase
      .from("users")
      .select("id, first_name, email, is_active, role")
      .in("id", technicianIds)
      .eq("is_active", true)
      .eq("role", "technician");
    if (error) throw error;

    const { data: apps, error: appsError } = await supabase
      .from("partner_applications")
      .select("user_id, insurance_expiry_date, status")
      .in("user_id", technicianIds)
      .eq("status", "approved");
    if (appsError) throw appsError;
    const appByUser = new Map((apps ?? []).map((app) => [app.user_id, app]));

    const { data: managers } = await supabase
      .from("users")
      .select("email")
      .eq("role", "manager")
      .eq("is_active", true);
    const managerEmails = (managers ?? [])
      .map((manager) => manager.email)
      .filter((email): email is string => Boolean(email));

    const frontendUrl = (Deno.env.get("FRONTEND_URL") || "https://depan.pro").replace(/\/+$/, "");
    const appEnv = Deno.env.get("APP_ENV") ?? "production";
    const testMode = Deno.env.get("EMAIL_TEST_MODE") === "true";
    const testRecipient = Deno.env.get("EMAIL_TEST_RECIPIENT")?.trim();
    const override = testMode && (appEnv === "development" || appEnv === "staging") && !!testRecipient;

    const today = todayDateOnly();
    let sent = 0;
    let failed = 0;
    let skipped = 0;
    let managersCopied = 0;

    for (const user of users ?? []) {
      if (!user.email) { skipped++; continue; }
      const app = appByUser.get(user.id);
      const expiry = parseDateOnly(app?.insurance_expiry_date ?? null);
      if (!expiry) { skipped++; continue; }

      const status = insuranceStatus(expiry, today);
      const milestone = status.expired
        ? (postExpiryMilestone(status.daysSinceExpiry) ?? "MANUAL")
        : (preExpiryMilestone(today, expiry) ?? "MANUAL");

      try {
        const { subject, html } = buildInsuranceRenewalReminderEmail({
          firstName: user.first_name || "",
          insuranceExpiryDate: displayDate(app!.insurance_expiry_date as string),
          delayLabel: status.expired
            ? `${status.daysSinceExpiry} jour${status.daysSinceExpiry > 1 ? "s" : ""}`
            : `${status.daysRemaining} jours`,
          deactivationDate: status.deactivationDate ? displayDate(status.deactivationDate) : null,
          milestone,
          managerCopied: !override && managerEmails.length > 0,
          managerUrl: `${frontendUrl}/manager/technicians`,
          expired: status.expired,
          deactivated: false,
        });
        const response = await resend.emails.send({
          from: `Depan.Pro <${fromEmail}>`,
          to: [override ? testRecipient : user.email],
          bcc: override ? undefined : managerEmails,
          subject: `${override ? "[TEST " + appEnv + "] " : ""}${subject}`,
          html,
        });
        if (response.error) failed++;
        else {
          sent++;
          if (!override && managerEmails.length > 0) managersCopied = managerEmails.length;
        }
      } catch (e) {
        console.error("insurance reminder email failed", user.id, e);
        failed++;
      }
    }

    return new Response(JSON.stringify({ sent, failed, skipped, managersCopied }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("send-insurance-renewal-reminder error:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Erreur" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
