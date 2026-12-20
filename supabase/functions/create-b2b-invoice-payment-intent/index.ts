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
    if (!invoiceId) return json({ error: "invoiceId requis" }, 400);

    const { data: invoice, error } = await supabase
      .from("b2b_invoices")
      .select("id, partner_id, number, status, total_ttc")
      .eq("id", invoiceId)
      .eq("partner_id", partner.id)
      .maybeSingle();
    if (error) throw error;
    if (!invoice) return json({ error: "Facture introuvable" }, 404);
    if (invoice.status === "paid") return json({ error: "Cette facture est déjà payée" }, 409);
    if (invoice.status !== "sent") {
      return json({ error: "Cette facture n'est pas encore payable" }, 409);
    }

    const totalTtc = Number(invoice.total_ttc ?? 0);
    const amount = Math.round(totalTtc * 100);
    if (amount <= 0) return json({ error: "Montant de facture invalide" }, 400);

    const stripe = await stripeRequest<{ id: string; client_secret: string }>(
      "/payment_intents",
      "POST",
      {
        amount,
        currency: "eur",
        payment_method_types: ["card"],
        description: `Facture B2B ${invoice.number || invoice.id}`,
        metadata: { type: "b2b_invoice", invoice_id: invoice.id, partner_id: partner.id },
        ...(partner.contact_email ? { receipt_email: partner.contact_email } : {}),
      },
    );
    if (!stripe.ok || !stripe.data?.id || !stripe.data?.client_secret) {
      console.error("Stripe payment intent error:", stripe.error);
      return json({ error: stripe.error || "Création du paiement impossible" }, 502);
    }

    const { error: insertError } = await supabase
      .from("b2b_invoice_payments")
      .insert({
        invoice_id: invoice.id,
        partner_id: partner.id,
        provider: "stripe",
        provider_payment_id: stripe.data.id,
        amount: totalTtc,
        currency: "eur",
        status: "pending",
      });
    if (insertError) {
      console.warn("b2b_invoice_payments insert failed:", insertError);
    }

    return json({
      clientSecret: stripe.data.client_secret,
      paymentIntentId: stripe.data.id,
      amount: totalTtc,
      currency: "eur",
    });
  } catch (error) {
    const mapped = authErrorStatus(error);
    if (mapped.status >= 500) console.error("create-b2b-invoice-payment-intent error:", error);
    return json({ error: mapped.message }, mapped.status);
  }
});
