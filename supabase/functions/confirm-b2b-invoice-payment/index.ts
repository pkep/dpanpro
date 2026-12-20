import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { authErrorStatus, requireB2bPartner } from "../_shared/b2b-auth.ts";
import { stripeRequest } from "../_shared/stripe.ts";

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
    const { partner } = await requireB2bPartner(req, supabase);
    const body = await req.json();
    const invoiceId = String(body.invoiceId || "").trim();
    const paymentIntentId = String(body.paymentIntentId || "").trim();
    if (!invoiceId || !paymentIntentId) return json({ error: "invoiceId et paymentIntentId requis" }, 400);

    const { data: invoice, error } = await supabase
      .from("b2b_invoices")
      .select("id, partner_id, status, total_ttc")
      .eq("id", invoiceId)
      .eq("partner_id", partner.id)
      .maybeSingle();
    if (error) throw error;
    if (!invoice) return json({ error: "Facture introuvable" }, 404);
    if (invoice.status === "paid") return json({ paid: true, invoiceId, alreadyPaid: true });

    const intent = await stripeRequest<{
      id: string;
      status: string;
      amount: number;
      metadata?: Record<string, string>;
    }>(`/payment_intents/${encodeURIComponent(paymentIntentId)}`, "GET");
    if (!intent.ok || !intent.data) {
      return json({ error: intent.error || "Paiement Stripe introuvable" }, 502);
    }
    if (intent.data.status !== "succeeded") {
      return json({ error: "Le paiement n'est pas finalisé", stripeStatus: intent.data.status }, 402);
    }
    if (
      intent.data.metadata?.type !== "b2b_invoice" ||
      intent.data.metadata?.invoice_id !== invoiceId ||
      intent.data.metadata?.partner_id !== partner.id
    ) {
      return json({ error: "Paiement non associé à cette facture" }, 400);
    }
    const expectedAmount = Math.round(Number(invoice.total_ttc ?? 0) * 100);
    if (Number(intent.data.amount) !== expectedAmount) {
      return json({ error: "Montant du paiement incohérent" }, 400);
    }

    const paidAt = new Date().toISOString();
    const { error: invoiceError } = await supabase
      .from("b2b_invoices")
      .update({ status: "paid", paid_at: paidAt })
      .eq("id", invoiceId);
    if (invoiceError) throw invoiceError;

    const { data: existingPayment } = await supabase
      .from("b2b_invoice_payments")
      .select("id")
      .eq("provider", "stripe")
      .eq("provider_payment_id", paymentIntentId)
      .maybeSingle();
    if (existingPayment?.id) {
      await supabase
        .from("b2b_invoice_payments")
        .update({ status: "succeeded", paid_at: paidAt, amount: Number(invoice.total_ttc) })
        .eq("id", existingPayment.id);
    } else {
      await supabase.from("b2b_invoice_payments").insert({
        invoice_id: invoiceId,
        partner_id: partner.id,
        provider: "stripe",
        provider_payment_id: paymentIntentId,
        amount: Number(invoice.total_ttc),
        currency: "eur",
        status: "succeeded",
        paid_at: paidAt,
      });
    }

    return json({ paid: true, invoiceId, paidAt });
  } catch (error) {
    const mapped = authErrorStatus(error);
    if (mapped.status >= 500) console.error("confirm-b2b-invoice-payment error:", error);
    return json({ error: mapped.message }, mapped.status);
  }
});
