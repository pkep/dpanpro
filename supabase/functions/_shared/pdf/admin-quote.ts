import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";
import { renderDocumentPdf } from "./document-layout.ts";
import { quoteB2bConfig } from "./quote-b2b.ts";
import { quoteB2cConfig } from "./quote-b2c.ts";
import { computeB2bVat } from "../b2b-vat.ts";

const CATEGORY_LABELS: Record<string, string> = {
  locksmith: "Serrurerie",
  plumbing: "Plomberie",
  electricity: "Électricité",
  glazing: "Vitrerie",
  heating: "Chauffage",
  aircon: "Climatisation",
  other: "Autre",
};

function dateFr(value: unknown): string {
  if (!value) return "";
  const d = new Date(String(value));
  if (Number.isNaN(d.getTime())) return String(value);
  return `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${d.getUTCFullYear()}`;
}

export async function renderAdminQuotePdf(
  supabase: SupabaseClient,
  quoteId: string,
): Promise<{ pdfBase64: string; filename: string }> {
  const { data: quote, error } = await supabase.from("quotes").select("*").eq("id", quoteId).maybeSingle();
  if (error) throw error;
  if (!quote) throw new Error("Devis introuvable");

  const { data: linesRaw, error: linesError } = await supabase
    .from("quote_lines")
    .select("*")
    .eq("quote_id", quoteId)
    .order("display_order", { ascending: true });
  if (linesError) throw linesError;
  const lines = linesRaw ?? [];
  if (lines.length === 0) throw new Error("Le devis ne contient aucune ligne");

  let technicianName = "Non assigné";
  if (quote.technician_id) {
    const { data: tech } = await supabase
      .from("users")
      .select("first_name, last_name")
      .eq("id", quote.technician_id)
      .maybeSingle();
    if (tech) technicianName = `${tech.first_name ?? ""} ${tech.last_name ?? ""}`.trim() || "Non assigné";
  }

  let constructionCompany = false;
  let partnerCompany: string | null = null;
  let partnerAddress: string | null = null;
  let partnerVat: string | null = null;
  if (quote.b2b_partner_id) {
    const { data: partner } = await supabase
      .from("b2b_partners")
      .select("company_name, address, postal_code, city, siret, vat_number, construction_company")
      .eq("id", quote.b2b_partner_id)
      .maybeSingle();
    if (partner) {
      constructionCompany = partner.construction_company === true;
      partnerCompany = partner.company_name ?? null;
      partnerAddress = [partner.address, [partner.city, partner.postal_code].filter(Boolean).join(" ")]
        .filter(Boolean).join(", ");
      partnerVat = partner.vat_number ?? null;
    }
  }

  const isB2b = quote.billing_type === "b2b" || Boolean(quote.b2b_partner_id);
  const totalHT = Number(quote.total_ht ?? 0);
  let vatRate = Number(quote.vat_rate ?? 0);
  let vatAmount = Number(quote.vat_amount ?? 0);
  let totalTTC = Number(quote.total_ttc ?? 0);
  let vatExempt = false;
  if (isB2b) {
    const b2bVat = computeB2bVat(totalHT, constructionCompany);
    vatRate = b2bVat.vatRate;
    vatAmount = b2bVat.vatAmount;
    totalTTC = b2bVat.totalTtc;
    vatExempt = b2bVat.vatExempt;
  }

  const firstName = String(quote.client_first_name ?? "").trim();
  const lastName = String(quote.client_last_name ?? "").trim();
  const name = `${firstName} ${lastName}`.trim() || String(quote.company_name ?? "").trim() || "Client";
  const companyName = partnerCompany || (String(quote.company_name ?? "").trim() || null);
  const clientAddress = String(quote.address ?? "").trim()
    ? [quote.address, [quote.postal_code, quote.city].filter(Boolean).join(" ")].filter(Boolean).join(", ")
    : partnerAddress;
  const answers = Array.isArray(quote.questionnaire_answers)
    ? (quote.questionnaire_answers as unknown[]).filter((a): a is string => typeof a === "string" && a.trim().length > 0)
    : [];
  const detail = String(quote.description ?? "").trim() || (answers.length ? answers.join(" · ") : null);

  const config = isB2b ? quoteB2bConfig : quoteB2cConfig;
  const conditionsLines: string[] = [...config.conditionsLines];
  if (quote.valid_until) {
    conditionsLines.unshift(`Devis valable jusqu'au ${dateFr(quote.valid_until)}.`);
  }
  conditionsLines.push(
    `Conditions de paiement : ${String(quote.payment_terms ?? "").trim() || (isB2b
      ? "paiement au début du mois suivant la facture"
      : "paiement en fin d'intervention")}.`,
  );
  conditionsLines.push("Pénalités de retard (professionnels) : taux d'intérêt légal majoré + indemnité forfaitaire de 40 €. Escompte : néant.");
  if (!isB2b) {
    conditionsLines.push("Droit de rétractation : 14 jours pour les contrats conclus à distance ou hors établissement.");
    conditionsLines.push("Médiateur de la consommation : aucun médiateur désigné à ce jour — contactez contact@depan.pro en cas de litige.");
    conditionsLines.push("Garanties légales : garantie de conformité et garantie des vices cachés applicables.");
  }
  if (quote.client_notes) conditionsLines.push(`Conditions particulières : ${String(quote.client_notes).trim()}`);

  const pdfBase64 = renderDocumentPdf({
    title: "DEVIS",
    numberLabel: "Devis N°",
    number: String(quote.reference ?? ""),
    date: quote.created_at ? new Date(String(quote.created_at)) : new Date(),
    clientLabel: "Devis pour :",
    metaLines: answers.length ? [`Pré-qualification : ${answers.join(" · ")}`] : [],
    service: CATEGORY_LABELS[String(quote.category ?? "")] ?? String(quote.category ?? ""),
    interventionDetail: detail,
    address: String(quote.address ?? ""),
    city: String(quote.city ?? ""),
    postalCode: String(quote.postal_code ?? ""),
    phone: String(quote.client_phone ?? ""),
    tracking: "",
    technician: technicianName,
    showCompanyDetails: isB2b,
    client: {
      name,
      company: companyName,
      email: quote.client_email ?? null,
      phone: quote.client_phone ?? null,
      address: clientAddress,
      vatNumber: quote.vat_number || partnerVat,
    },
    lines: lines.map((line: Record<string, unknown>) => ({
      label: String(line.label ?? "Prestation"),
      description: line.description ? String(line.description) : null,
      quantity: Number(line.multiplier ?? 1),
      unitPrice: Number(line.base_price ?? 0),
      total: Number(line.calculated_price ?? 0),
    })),
    totalHT,
    vatRate,
    vat: vatAmount,
    totalTTC,
    vatExempt,
    conditionsTitle: "Conditions générales :",
    conditionsLines,
    signature: {
      data: null,
      id: null,
      place: quote.city || null,
      date: null,
    },
  });

  return { pdfBase64, filename: `devis-${quote.reference}.pdf` };
}
