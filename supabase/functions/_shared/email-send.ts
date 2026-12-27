export interface SendEmailArgs {
  to: string[];
  cc?: string[];
  subject: string;
  html: string;
  replyTo?: string;
  attachments?: Array<{ filename: string; content: string }>;
}

export interface SendEmailResult {
  ok: boolean;
  error?: string;
}

export async function sendResendEmail(args: SendEmailArgs): Promise<SendEmailResult> {
  const recipients = [...new Set(args.to.map((e) => e.trim()).filter(Boolean))];
  if (recipients.length === 0) return { ok: false, error: "Aucun destinataire" };
  const cc = [...new Set((args.cc ?? []).map((e) => e.trim()).filter(Boolean))]
    .filter((e) => !recipients.includes(e));

  const apiKey = Deno.env.get("RESEND_API_KEY");
  if (!apiKey) return { ok: false, error: "RESEND_API_KEY non configuré" };
  const fromEmail = Deno.env.get("RESEND_FROM_EMAIL") || "noreply@depan-pro.com";

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: `Depan.Pro <${fromEmail}>`,
        to: recipients,
        ...(cc.length ? { cc } : {}),
        subject: args.subject,
        html: args.html,
        ...(args.replyTo ? { reply_to: args.replyTo } : {}),
        ...(args.attachments && args.attachments.length ? { attachments: args.attachments } : {}),
      }),
    });
    if (!response.ok) {
      const text = await response.text();
      return { ok: false, error: text || `Resend HTTP ${response.status}` };
    }
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

export function parseEmailList(value: string | undefined | null): string[] {
  if (!value) return [];
  return value.split(",").map((e) => e.trim()).filter(Boolean);
}
