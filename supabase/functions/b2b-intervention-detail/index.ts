import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { authErrorStatus, requireB2bPartner } from "../_shared/b2b-auth.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

function dueDateFor(periodStart: string | null, periodEnd: string | null): string | null {
  const base = periodEnd || periodStart;
  if (!base) return null;
  const d = new Date(`${base}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 3))
    .toISOString().slice(0, 10);
}

async function loadDetail(
  // deno-lint-ignore no-explicit-any
  supabase: any,
  partnerId: string,
  interventionId: string,
) {
  const { data: i, error } = await supabase
    .from("interventions")
    .select("id, tracking_code, b2b_order_reference, category, status, title, description, address, city, postal_code, priority, estimated_price, final_price, quote_pdf_url, invoice_pdf_url, b2b_invoice_id, client_first_name, client_last_name, b2b_site_id, b2b_report, b2b_note, created_at, completed_at, accepted_at, started_at, arrived_at, quote_signed_at")
    .eq("id", interventionId)
    .eq("b2b_partner_id", partnerId)
    .maybeSingle();
  if (error) throw error;
  if (!i) return null;

  let siteName: string | null = null;
  if (i.b2b_site_id) {
    const { data: site } = await supabase
      .from("b2b_sites")
      .select("name")
      .eq("id", i.b2b_site_id)
      .maybeSingle();
    siteName = site?.name ?? null;
  }

  let invoice: Record<string, unknown> | null = null;
  if (i.b2b_invoice_id) {
    const { data: inv } = await supabase
      .from("b2b_invoices")
      .select("id, number, status, period_start, period_end, total_ht, vat_amount, total_ttc, pdf_url")
      .eq("id", i.b2b_invoice_id)
      .maybeSingle();
    invoice = inv ?? null;
  }

  const { data: historyRows } = await supabase
    .from("intervention_history_status")
    .select("status, changed_at")
    .eq("intervention_id", interventionId)
    .order("changed_at", { ascending: true });

  return {
    intervention: {
      id: i.id,
      trackingCode: i.tracking_code,
      b2bOrderReference: i.b2b_order_reference,
      reference: i.tracking_code || i.b2b_order_reference || String(i.id).slice(0, 8).toUpperCase(),
      category: i.category,
      status: String(i.status ?? "").replace("new_", "new"),
      title: i.title,
      description: i.description,
      address: i.address,
      city: i.city,
      postalCode: i.postal_code,
      priority: i.priority,
      estimatedPrice: i.estimated_price,
      finalPrice: i.final_price,
      quotePdfUrl: i.quote_pdf_url,
      invoicePdfUrl: i.invoice_pdf_url,
      b2bInvoiceId: i.b2b_invoice_id,
      b2bInvoiceNumber: invoice?.number ?? null,
      b2bInvoiceStatus: invoice?.status ?? null,
      b2bInvoicePdfUrl: invoice?.pdf_url ?? null,
      b2bInvoiceDueDate: invoice ? dueDateFor(
        (invoice.period_start as string | null) ?? null,
        (invoice.period_end as string | null) ?? null,
      ) : null,
      b2bInvoiceTotalHt: invoice?.total_ht ?? null,
      b2bInvoiceVatAmount: invoice?.vat_amount ?? null,
      b2bInvoiceTotalTtc: invoice?.total_ttc ?? null,
      b2bInvoicePeriodStart: invoice?.period_start ?? null,
      b2bInvoicePeriodEnd: invoice?.period_end ?? null,
      clientFirstName: i.client_first_name,
      clientLastName: i.client_last_name,
      b2bSiteId: i.b2b_site_id,
      b2bSiteName: siteName,
      b2bReport: i.b2b_report,
      b2bNote: i.b2b_note,
      createdAt: i.created_at,
      completedAt: i.completed_at,
      acceptedAt: i.accepted_at,
      startedAt: i.started_at,
      arrivedAt: i.arrived_at,
      quoteSignedAt: i.quote_signed_at,
    },
    timeline: (historyRows ?? []).map((h: { status: string; changed_at: string }) => ({
      status: h.status,
      changedAt: h.changed_at,
    })),
  };
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "GET" && req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { partner } = await requireB2bPartner(req, supabase);

    let interventionId = "";
    let note: string | undefined;

    if (req.method === "GET") {
      interventionId = (new URL(req.url).searchParams.get("id") || "").trim();
    } else {
      const body = await req.json();
      interventionId = String(body.interventionId || body.id || "").trim();
      if (body.note !== undefined) note = String(body.note ?? "");
    }
    if (!interventionId) return json({ error: "interventionId requis" }, 400);

    if (note !== undefined) {
      if (note.length > 5000) return json({ error: "Note trop longue (5000 caractères max)" }, 400);
      const { data: updated, error: updateError } = await supabase
        .from("interventions")
        .update({ b2b_note: note.trim() ? note.trim() : null })
        .eq("id", interventionId)
        .eq("b2b_partner_id", partner.id)
        .select("id")
        .maybeSingle();
      if (updateError) throw updateError;
      if (!updated) return json({ error: "Intervention introuvable" }, 404);
    }

    const detail = await loadDetail(supabase, partner.id, interventionId);
    if (!detail) return json({ error: "Intervention introuvable" }, 404);
    return json(detail);
  } catch (error) {
    const mapped = authErrorStatus(error);
    if (mapped.status >= 500) console.error("b2b-intervention-detail error:", error);
    return json({ error: mapped.message }, mapped.status);
  }
});
