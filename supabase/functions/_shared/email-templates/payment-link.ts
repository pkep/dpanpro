import { wrapInBaseLayout } from "./base-layout.ts";
import { button, infoTable, notice, paragraph, signoff } from "./components.ts";

export interface PaymentLinkEmailData {
  firstName?: string | null;
  trackingCode: string;
  categoryLabel: string;
  address: string;
  amountTtc: number;
  paymentUrl: string;
}

export function buildPaymentLinkEmailHtml(data: PaymentLinkEmailData): { subject: string; html: string } {
  const amount = new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
  }).format(data.amountTtc);
  const greeting = data.firstName ? `Bonjour ${data.firstName},` : "Bonjour,";
  const bodyContent = [
    paragraph(greeting),
    paragraph("Voici votre lien de paiement sécurisé pour votre intervention Dépan.Pro."),
    infoTable([
      { label: "Intervention", value: data.categoryLabel },
      { label: "Référence", value: data.trackingCode || "—" },
      { label: "Adresse", value: data.address || "—" },
      { label: "Montant", value: amount },
    ]),
    button("Régler mon intervention", data.paymentUrl),
    notice(
      "Le lien vous permet d'autoriser le paiement par carte bancaire de manière sécurisée (Stripe). "
        + "Aucun montant n'est débité avant la fin de l'intervention.",
      "green",
    ),
    paragraph("Si vous n'êtes pas à l'origine de cette demande, ignorez simplement cet email."),
    signoff(),
  ].join("");
  return {
    subject: `Depan.Pro : Votre lien de paiement${data.trackingCode ? ` (${data.trackingCode})` : ""}`,
    html: wrapInBaseLayout({
      headerTitle: "Votre lien de paiement",
      headerSubtitle: data.trackingCode || "Intervention Dépan.Pro",
      bodyContent,
    }),
  };
}
