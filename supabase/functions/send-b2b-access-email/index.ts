import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";
import {
  buildB2bAccessReminderEmail,
  buildB2bAccountCreatedEmail,
} from "../_shared/email-templates/b2b-access.ts";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));
const fromEmail = Deno.env.get("RESEND_FROM_EMAIL") || "noreply@depan-pro.com";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface B2bAccessEmailRequest {
  email: string;
  firstName: string;
  tempPassword: string;
  mode: "created" | "reminder";
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const { email, firstName, tempPassword, mode }: B2bAccessEmailRequest = await req.json();
    if (!email || !firstName || !tempPassword || !mode) {
      return new Response(JSON.stringify({ error: "Champs requis manquants" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const appEnv = Deno.env.get("APP_ENV") ?? "production";
    const testMode = Deno.env.get("EMAIL_TEST_MODE") === "true";
    const testRecipient = Deno.env.get("EMAIL_TEST_RECIPIENT")?.trim();
    const nonProd = appEnv === "development" || appEnv === "staging";
    const overridden = testMode && nonProd && !!testRecipient;
    const recipient = overridden ? testRecipient! : email;
    const subjectPrefix = overridden ? `[TEST ${appEnv}] ` : "";

    const built = mode === "created"
      ? buildB2bAccountCreatedEmail({ firstName, email, tempPassword })
      : buildB2bAccessReminderEmail({ firstName, email, tempPassword });

    const response = await resend.emails.send({
      from: `Depan.Pro <${fromEmail}>`,
      to: [recipient],
      subject: `${subjectPrefix}${built.subject}`,
      html: built.html,
    });
    if (response.error) throw new Error(response.error.message || "Resend error");

    return new Response(JSON.stringify({ success: true, messageId: response.data?.id }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("send-b2b-access-email error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Erreur lors de l'envoi" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
