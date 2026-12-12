import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { buildInsuranceRenewalReminderEmail } from "../_shared/email-templates/insurance-renewal-reminder.ts";
import {
  insuranceStatus,
  parseDateOnly,
  postExpiryMilestone,
  todayDateOnly,
} from "../_shared/insurance-expiry.ts";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));
const fromEmail = Deno.env.get("RESEND_FROM_EMAIL") || "noreply@depan-pro.com";
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function displayDate(value: string): string {
  return value.split("-").reverse().join("/");
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
  const runId = crypto.randomUUID();
  await supabase.from("job_runs").insert({ id: runId, job_name: "technicianExpiredInsuranceJob", status: "running" });

  try {
    const { data: apps, error: appError } = await supabase
      .from("partner_applications")
      .select("user_id, insurance_expiry_date")
      .eq("status", "approved")
      .not("user_id", "is", null)
      .not("insurance_expiry_date", "is", null);
    if (appError) throw appError;

    const appByUser = new Map(
      (apps ?? [])
        .filter((app) => app.user_id && app.insurance_expiry_date)
        .map((app) => [app.user_id as string, app]),
    );
    const userIds = [...appByUser.keys()];
    if (userIds.length === 0) {
      await supabase.from("job_runs").update({
        status: "success", finished_at: new Date().toISOString(), processed_count: 0,
      }).eq("id", runId);
      return new Response(JSON.stringify({ sent: 0, deactivated: 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: users, error } = await supabase
      .from("users")
      .select("id, first_name, email, is_active, role")
      .in("id", userIds)
      .eq("role", "technician");
    if (error) throw error;

    const { data: reminders } = await supabase
      .from("technician_insurance_reminders")
      .select("technician_id, insurance_expiry_date, milestone")
      .in("technician_id", userIds);
    const alreadySent = new Set(
      (reminders ?? []).map((r) => `${r.technician_id}|${r.insurance_expiry_date}|${r.milestone}`),
    );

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
    let deactivated = 0;

    for (const user of users ?? []) {
      if (!user.email) continue;
      const app = appByUser.get(user.id);
      if (!app?.insurance_expiry_date) continue;
      const expiry = parseDateOnly(app.insurance_expiry_date);
      if (!expiry) continue;
      const status = insuranceStatus(expiry, today);
      if (!status.expired) continue;
      const milestone = postExpiryMilestone(status.daysSinceExpiry);
      if (!milestone) continue;

      const key = `${user.id}|${app.insurance_expiry_date}|${milestone}`;
      if (milestone === "DEACTIVATED") {
        if (!user.is_active) continue;
        await supabase.from("users").update({ is_active: false }).eq("id", user.id);
        await supabase.from("technician_availability").upsert(
          { technician_id: user.id, is_available: false, last_status_change: new Date().toISOString() },
          { onConflict: "technician_id" },
        );
        if (!alreadySent.has(key)) {
          await supabase.from("technician_insurance_reminders").insert({
            technician_id: user.id,
            insurance_expiry_date: app.insurance_expiry_date,
            milestone,
          });
        }
        try {
          const { subject, html } = buildInsuranceRenewalReminderEmail({
            firstName: user.first_name || "",
            insuranceExpiryDate: displayDate(app.insurance_expiry_date),
            delayLabel: `${status.daysSinceExpiry} jours`,
            deactivationDate: status.deactivationDate ? displayDate(status.deactivationDate) : null,
            milestone,
            managerCopied: !override && managerEmails.length > 0,
            managerUrl: `${frontendUrl}/manager/technicians`,
            expired: true,
            deactivated: true,
          });
          const response = await resend.emails.send({
            from: `Depan.Pro <${fromEmail}>`,
            to: [override ? testRecipient : user.email],
            bcc: override ? undefined : managerEmails,
            subject: `${override ? "[TEST " + appEnv + "] " : ""}${subject}`,
            html,
          });
          if (!response.error) sent++;
        } catch (e) {
          console.error("insurance deactivation email failed", user.id, e);
        }
        deactivated++;
        continue;
      }

      if (!user.is_active || alreadySent.has(key)) continue;
      try {
        const { subject, html } = buildInsuranceRenewalReminderEmail({
          firstName: user.first_name || "",
          insuranceExpiryDate: displayDate(app.insurance_expiry_date),
          delayLabel: `${status.daysSinceExpiry} jour${status.daysSinceExpiry > 1 ? "s" : ""}`,
          deactivationDate: status.deactivationDate ? displayDate(status.deactivationDate) : null,
          milestone,
          managerCopied: !override && managerEmails.length > 0,
          managerUrl: `${frontendUrl}/manager/technicians`,
          expired: true,
          deactivated: false,
        });
        const response = await resend.emails.send({
          from: `Depan.Pro <${fromEmail}>`,
          to: [override ? testRecipient : user.email],
          bcc: override ? undefined : managerEmails,
          subject: `${override ? "[TEST " + appEnv + "] " : ""}${subject}`,
          html,
        });
        if (response.error) continue;
        await supabase.from("technician_insurance_reminders").insert({
          technician_id: user.id,
          insurance_expiry_date: app.insurance_expiry_date,
          milestone,
        });
        sent++;
      } catch (e) {
        console.error("insurance post-expiry reminder failed", user.id, e);
      }
    }

    await supabase.from("job_runs").update({
      status: "success", finished_at: new Date().toISOString(),
      processed_count: sent,
      metadata: { deactivated },
    }).eq("id", runId);
    return new Response(JSON.stringify({ sent, deactivated }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    await supabase.from("job_runs").update({
      status: "failed", finished_at: new Date().toISOString(),
      error_message: error instanceof Error ? error.message : String(error),
    }).eq("id", runId);
    return new Response(JSON.stringify({ error: "batch failed" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
