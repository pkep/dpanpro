import { wrapInBaseLayout } from "./base-layout.ts";
import { button, infoTable, notice, paragraph, signoff } from "./components.ts";

export interface B2bContactRequestData {
  reference: string;
  requestType: string;
  firstName: string;
  lastName: string;
  company?: string | null;
  email: string;
  phone?: string | null;
  message: string;
}

const CONTACT_TYPE_LABELS: Record<string, string> = {
  devis: "Devis",
  intervention_urgente: "Intervention urgente",
  devenir_partenaire: "Devenir partenaire",
  support_compte: "Support compte",
  autre: "Autre",
};

export function buildB2bContactRequestEmail(
  data: B2bContactRequestData,
): { subject: string; html: string } {
  const typeLabel = CONTACT_TYPE_LABELS[data.requestType] ?? data.requestType;
  const name = `${data.firstName} ${data.lastName}`.trim();
  const bodyContent = [
    paragraph("Une nouvelle demande de contact B2B a été reçue."),
    infoTable([
      { label: "Référence", value: data.reference },
      { label: "Type de demande", value: typeLabel },
      { label: "Nom", value: name },
      { label: "Société", value: data.company || "—" },
      { label: "Email", value: data.email },
      { label: "Téléphone", value: data.phone || "—" },
    ]),
    `<div style="background:#F4F6F1;border-left:6px solid #0C7356;border-radius:14px;padding:20px 22px;margin:22px 0;">
      <p style="margin:0 0 8px 0;font-size:13px;font-weight:700;letter-spacing:0.6px;color:#0C7356;text-transform:uppercase;">Message</p>
      <p style="margin:0;font-size:15px;line-height:24px;color:#3A4A47;white-space:pre-wrap;">${data.message}</p>
    </div>`,
    paragraph(`Répondre directement à cet email pour contacter ${name} (${data.email}).`),
  ].join("");

  const companyOrName = (data.company || '').trim() || name;
  return {
    subject: `Depan.Pro: [Contact B2B] ${typeLabel} — ${companyOrName} (${data.reference})`,
    html: wrapInBaseLayout({
      headerTitle: "Nouvelle demande de contact B2B",
      headerSubtitle: `${typeLabel} — ${data.reference}`,
      bodyContent,
    }),
  };
}

export function buildB2bContactConfirmationEmail(data: {
  reference: string;
  firstName: string;
}): { subject: string; html: string } {
  const bodyContent = [
    paragraph(`Bonjour ${data.firstName},`),
    paragraph("Nous avons bien reçu votre demande et vous remercions de votre confiance."),
    infoTable([
      { label: "Référence", value: data.reference },
      { label: "Statut", value: "Reçue" },
      { label: "Délai de réponse", value: "Sous 24 h ouvrées" },
    ]),
    notice("Un interlocuteur identifié suivra votre demande.", "green"),
    paragraph("Pour ajouter une information, répondez directement à cet email."),
    signoff(),
  ].join("");
  return {
    subject: `Depan.Pro: Votre demande a bien été reçue (${data.reference})`,
    html: wrapInBaseLayout({
      headerTitle: "Demande envoyée",
      headerSubtitle: `Référence ${data.reference}`,
      bodyContent,
    }),
  };
}

export interface B2bDemoRequestData {
  reference: string;
  firstName: string;
  lastName: string;
  company: string;
  email: string;
  phone?: string | null;
  siret: string;
  teamSize?: string | null;
  format: string;
  scheduledLabel?: string | null;
  objectives: string;
}

const FORMAT_LABELS: Record<string, string> = {
  visio: "En visio",
  site: "Sur site",
  telephone: "Téléphone",
};

export function buildB2bDemoRequestEmail(
  data: B2bDemoRequestData,
): { subject: string; html: string } {
  const name = `${data.firstName} ${data.lastName}`.trim();
  const formatLabel = FORMAT_LABELS[data.format] ?? data.format;
  const rows = [
    { label: "Référence", value: data.reference },
    { label: "Nom", value: name },
    { label: "Société", value: data.company },
    { label: "Email", value: data.email },
    { label: "Téléphone", value: data.phone || "—" },
    { label: "SIRET", value: data.siret },
    { label: "Taille équipe", value: data.teamSize || "—" },
    { label: "Format", value: formatLabel },
  ];
  if (data.scheduledLabel) rows.push({ label: "Créneau réservé", value: data.scheduledLabel });
  const bodyContent = [
    paragraph(data.scheduledLabel
      ? "Une demande de démo B2B a été réservée sur Calendly."
      : "Une nouvelle demande de démo B2B a été reçue."),
    infoTable(rows),
    `<div style="background:#F4F6F1;border-left:6px solid #0C7356;border-radius:14px;padding:20px 22px;margin:22px 0;">
      <p style="margin:0 0 8px 0;font-size:13px;font-weight:700;letter-spacing:0.6px;color:#0C7356;text-transform:uppercase;">Objectifs</p>
      <p style="margin:0;font-size:15px;line-height:24px;color:#3A4A47;white-space:pre-wrap;">${data.objectives}</p>
    </div>`,
  ].join("");
  return {
    subject: `Depan.Pro: [Démo B2B] ${data.company} — ${name} (${data.reference})`,
    html: wrapInBaseLayout({
      headerTitle: "Nouvelle demande de démo B2B",
      headerSubtitle: `${data.company} — ${data.reference}`,
      bodyContent,
    }),
  };
}

export function buildB2bDemoConfirmationEmail(data: {
  reference: string;
  firstName: string;
  calendlyUrl?: string | null;
}): { subject: string; html: string } {
  const bodyContent = [
    paragraph(`Bonjour ${data.firstName},`),
    paragraph("Nous avons bien reçu votre demande de démonstration personnalisée."),
    infoTable([
      { label: "Référence", value: data.reference },
      { label: "Statut", value: "Demande reçue" },
      { label: "Interlocuteur", value: "Équipe commerciale Dépan.Pro" },
    ]),
    data.calendlyUrl
      ? paragraph("Choisissez dès maintenant votre créneau de démo en ligne :") + button("Choisir mon créneau", data.calendlyUrl)
      : paragraph("L’équipe commerciale vous contactera sous 24 h ouvrées pour convenir d’un créneau."),
    notice("Démonstration d’1 h, sans engagement, adaptée à votre activité.", "green"),
    signoff(),
  ].join("");
  return {
    subject: `Depan.Pro: Votre demande de démo est reçue (${data.reference})`,
    html: wrapInBaseLayout({
      headerTitle: "Demande de démo reçue",
      headerSubtitle: `Référence ${data.reference}`,
      bodyContent,
    }),
  };
}

export function buildB2bDemoScheduledEmail(data: {
  reference: string;
  firstName: string;
  scheduledAt: string;
  timezone: string;
  format: string;
  calendarUrl?: string | null;
}): { subject: string; html: string } {
  const date = new Date(data.scheduledAt);
  const formatted = Number.isNaN(date.getTime())
    ? data.scheduledAt
    : new Intl.DateTimeFormat("fr-FR", {
      dateStyle: "full",
      timeStyle: "short",
      timeZone: data.timezone || "Europe/Paris",
    }).format(date);
  const bodyContent = [
    paragraph(`Bonjour ${data.firstName},`),
    paragraph("Votre démonstration Dépan.Pro est bien réservée."),
    infoTable([
      { label: "Référence", value: data.reference },
      { label: "Date et heure", value: formatted },
      { label: "Format", value: FORMAT_LABELS[data.format] ?? data.format },
      { label: "Durée", value: "1 h" },
      { label: "Interlocuteur", value: "Équipe commerciale Dépan.Pro" },
    ]),
    data.calendarUrl ? button("Ajouter au calendrier", data.calendarUrl) : "",
    paragraph("Un changement ? Répondez directement à cet email."),
    signoff(),
  ].join("");
  return {
    subject: `Depan.Pro: Votre démo est confirmée (${data.reference})`,
    html: wrapInBaseLayout({
      headerTitle: "Rendez-vous confirmé",
      headerSubtitle: formatted,
      bodyContent,
    }),
  };
}

export function buildB2bEmailChangeCodeEmail(data: {
  firstName: string;
  code: string;
  newEmail: string;
}): { subject: string; html: string } {
  const bodyContent = [
    paragraph(`Bonjour ${data.firstName},`),
    paragraph(`Vous avez demandé à modifier l’adresse de réception de votre espace partenaire B2B vers <strong>${data.newEmail}</strong>.`),
    notice(
      `<span style="font-size:26px;font-weight:800;letter-spacing:6px;color:#141F25;">${data.code}</span>`,
      "green",
      "Votre code de vérification",
    ),
    paragraph("Ce code est valable 15 minutes. Si vous n’êtes pas à l’origine de cette demande, ignorez cet email."),
    signoff(),
  ].join("");
  return {
    subject: "Depan.Pro: Code de vérification pour votre nouvelle adresse",
    html: wrapInBaseLayout({
      headerTitle: "Modification de votre adresse",
      headerSubtitle: "Code de vérification",
      bodyContent,
    }),
  };
}
