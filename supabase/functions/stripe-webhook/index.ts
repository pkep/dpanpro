import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function verifyStripeSignature(header: string | null, rawBody: string, secret: string): Promise<boolean> {
  if (!header || !secret) return false;
  const parts = new Map<string, string>();
  for (const piece of header.split(",")) {
    const idx = piece.indexOf("=");
    if (idx > 0) parts.set(piece.slice(0, idx).trim(), piece.slice(idx + 1).trim());
  }
  const t = parts.get("t");
  const v1 = parts.get("v1");
  if (!t || !v1 || !/^\d+$/.test(t)) return false;
  if (Math.abs(Math.floor(Date.now() / 1000) - Number(t)) > 300) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const data = new TextEncoder().encode(`${t}.${rawBody}`);
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", key, data));
  return timingSafeEqual(toHex(signature), v1.toLowerCase());
}

serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const secret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
  if (!secret) {
    console.error("[stripe-webhook] STRIPE_WEBHOOK_SECRET manquant");
    return json({ error: "STRIPE_WEBHOOK_SECRET manquant" }, 500);
  }
  const rawBody = await req.text();
  const valid = await verifyStripeSignature(req.headers.get("Stripe-Signature"), rawBody, secret);
  if (!valid) return json({ error: "Signature invalide" }, 400);

  try {
    const event = JSON.parse(rawBody) as {
      type?: string;
      data?: { object?: Record<string, unknown> };
    };
    if (event.type !== "payment_intent.succeeded") {
      return json({ received: true, ignored: true });
    }
    const intent = event.data?.object ?? {};
    const metadata = (intent.metadata ?? {}) as Record<string, string>;
    if (metadata.type !== "b2b_invoice" || !metadata.invoice_id) {
      return json({ received: true, ignored: true });
    }
    const invoiceId = metadata.invoice_id;
    const partnerId = metadata.partner_id;
    const paymentIntentId = String(intent.id ?? "");
    const amount = Number(intent.amount_received ?? intent.amount ?? 0) / 100;

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { data: invoice, error } = await supabase
      .from("b2b_invoices")
      .select("id, partner_id, status")
      .eq("id", invoiceId)
      .maybeSingle();
    if (error) throw error;
    if (!invoice) {
      console.warn("[stripe-webhook] facture introuvable", invoiceId);
      return json({ received: true, matched: false });
    }
    if (partnerId && String(invoice.partner_id) !== partnerId) {
      console.warn("[stripe-webhook] partner_id incohérent", invoiceId);
      return json({ received: true, matched: false });
    }
    if (invoice.status === "paid") return json({ received: true, alreadyPaid: true });

    const paidAt = new Date().toISOString();
    const { error: invoiceError } = await supabase
      .from("b2b_invoices")
      .update({ status: "paid", paid_at: paidAt })
      .eq("id", invoiceId);
    if (invoiceError) throw invoiceError;

    const { data: existing } = await supabase
      .from("b2b_invoice_payments")
      .select("id")
      .eq("provider", "stripe")
      .eq("provider_payment_id", paymentIntentId)
      .maybeSingle();
    if (existing?.id) {
      await supabase
        .from("b2b_invoice_payments")
        .update({ status: "succeeded", paid_at: paidAt, amount })
        .eq("id", existing.id);
    } else {
      await supabase.from("b2b_invoice_payments").insert({
        invoice_id: invoiceId,
        partner_id: invoice.partner_id,
        provider: "stripe",
        provider_payment_id: paymentIntentId,
        amount,
        currency: "eur",
        status: "succeeded",
        paid_at: paidAt,
      });
    }
    return json({ received: true, paid: true });
  } catch (error) {
    console.error("[stripe-webhook] error:", error);
    return json({ error: error instanceof Error ? error.message : "Erreur interne" }, 500);
  }
});
