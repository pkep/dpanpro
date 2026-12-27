/**
 * SMS Message Templates
 * Centralizes all SMS message content for Depan.Pro.
 * Each function returns the SMS body string.
 */

const PREFIX = "Depan.Pro:";

// ── Status Change ──────────────────────────────────────────────────
interface StatusChangeSmsData {
  emoji: string;
  statusMessage: string;
  trackingCode: string | null;
  trackingUrl: string;
  interventionId: string;
  baseUrl: string;
  isCompleted: boolean;
}

export function buildStatusChangeSms(data: StatusChangeSmsData): string {
  const ratingPrompt = data.isCompleted
    ? ` Notez votre experience: ${data.baseUrl}/intervention/${data.interventionId}#rating`
    : "";

  return `${data.emoji} ${PREFIX} ${data.statusMessage}. Ref: ${data.trackingCode || "N/A"}.${ratingPrompt} Suivez: ${data.trackingUrl}`;
}

// ── Quote Modification ─────────────────────────────────────────────
interface QuoteModificationSmsData {
  totalAdditionalAmount: number;
  approvalUrl: string;
}

export function buildQuoteModificationSms(data: QuoteModificationSmsData): string {
  return `${PREFIX} Le technicien propose ${data.totalAdditionalAmount.toFixed(2)}€ de prestations supplementaires pour votre intervention. Validez ici: ${data.approvalUrl}`;
}

// ── Quote Signed ────────────────────────────────────────────────────
interface QuoteSignedSmsData {
  trackingCode: string;
}

export function buildQuoteSignedSms(data: QuoteSignedSmsData): string {
  return `${PREFIX} Votre devis a été validé et signé. L'intervention est en cours. Ref: ${data.trackingCode}`;
}

// ── Cancellation Invoice ────────────────────────────────────────────
interface CancellationInvoiceSmsData {
  invoiceNumber: string;
  trackingCode: string;
  totalTTC: number;
}

export function buildCancellationInvoiceSms(data: CancellationInvoiceSmsData): string {
  return `${PREFIX} Facture d'annulation ${data.invoiceNumber}. Suite à l'annulation de l'intervention ${data.trackingCode} après l'arrivée du technicien, un montant de ${data.totalTTC.toFixed(2)} € TTC vous est facturé. Facture envoyée par email.`;
}

// ── Payment Required ────────────────────────────────────────────────
interface PaymentRequiredSmsData {
  trackingCode: string;
  trackingUrl: string;
  paymentUrl: string;
}

export function buildPaymentRequiredSms(data: PaymentRequiredSmsData): string {
  return `${PREFIX} autorisation de paiement requise.\nUne action est requise pour avancer dans l'intervention. Cliquer pour procéder au paiement: ${data.paymentUrl}\n\nPour suivre le étape de l'intervention ouvrez: ${data.trackingUrl}\nCode: ${data.trackingCode}`;
}

// ── Manual Dispatch / assignation (technician) ──────────────────────
interface ManualDispatchSmsData {
  categoryLabel: string;
  city: string;
  address: string;
  /** Lien générique (legacy). Utilisé si `interventionUrl` est absent. */
  dashboardUrl: string;
  /** Référence d'intervention (tracking code). */
  trackingCode?: string | null;
  /** Lien direct vers l'intervention côté technicien. */
  interventionUrl?: string | null;
}

export function buildManualDispatchSms(data: ManualDispatchSmsData): string {
  const link = data.interventionUrl || data.dashboardUrl;
  const ref = data.trackingCode ? ` Ref: ${data.trackingCode}.` : "";
  return `${PREFIX} Nouvelle intervention assignee: ${data.categoryLabel} a ${data.city}. ${data.address}.${ref}\nSi vous etes en route, mettez a jour l'intervention dans l'app: ${link}`;
}

// ── Technician Dispatch ─────────────────────────────────────────────
interface TechnicianDispatchSmsData {
  categoryLabel: string;
  city: string;
  address: string;
  postalCode: string;
  /** Niveau d'urgence déduit de `interventions.priority`. */
  priority?: string | null;
  /** Utilisé si les réponses au questionnaire sont absentes. */
  description?: string | null;
  /** Si renseigné : mission pour le compte d'un partenaire B2B. */
  b2bCompanyName?: string | null;
  acceptanceUrl: string;
  questionnaireAnswers?: string[];
  scheduledAt?: string; // ISO date, only for scheduled interventions
}

/** Libellés du niveau d'urgence (colonne « Urgence »). */
const EMERGENCY_LEVELS: Record<string, string> = {
  urgent: "Urgence",
  high: "Prioritaire",
  normal: "Standard",
  low: "Standard",
};

function emergencyLevel(priority?: string | null): string {
  return EMERGENCY_LEVELS[priority ?? ""] ?? "Standard";
}

export function buildTechnicianDispatchSms(data: TechnicianDispatchSmsData): string {
  // Détails : réponses au questionnaire, sinon la description (le client y explique son problème).
  const details =
    data.questionnaireAnswers && data.questionnaireAnswers.length > 0
      ? data.questionnaireAnswers.join(" | ")
      : (data.description ?? "").trim();
  const answersLine = details ? `\nDetails: ${details}.` : "";

  const scheduledLine = data.scheduledAt
    ? `\n\nPlanifié le ${new Date(data.scheduledAt).toLocaleString("fr-FR", {
        weekday: "long",
        day: "2-digit",
        month: "long",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Europe/Paris",
      })}.\n`
    : "";

  // Mission B2B : préciser la société pour le compte de laquelle on intervient
  const missionLine = data.b2bCompanyName
    ? `Nouvelle mission [${emergencyLevel(data.priority)}] pour le compte de [${data.b2bCompanyName}] : ${data.categoryLabel} a ${data.city}.`
    : `Nouvelle mission [${emergencyLevel(data.priority)}] : ${data.categoryLabel} a ${data.city}.`;

  return `${PREFIX} ${missionLine}\n${data.address}, ${data.postalCode}.${scheduledLine}${answersLine}\n\nCliquez sur le lien pour accepter l'intervention: ${data.acceptanceUrl}.`;
}

// ── Payment Captured (technician confirmation) ──────────────────────
interface PaymentCapturedSmsData {
  amount: string;
  interventionTitle: string;
}

export function buildPaymentCapturedSms(data: PaymentCapturedSmsData): string {
  return `${PREFIX} Paiement de ${data.amount} € confirmé pour l'intervention ${data.interventionTitle}.`;
}

// ── Payment Authorized (technician) ─────────────────────────────────
interface PaymentAuthorizedTechSmsData {
  trackingCode: string;
  categoryLabel: string;
  city: string;
}

export function buildPaymentAuthorizedTechSms(data: PaymentAuthorizedTechSmsData): string {
  return `✅ ${PREFIX} Le client a autorisé le paiement pour l'intervention ${data.categoryLabel} à ${data.city}. Ref: ${data.trackingCode}. Vous pouvez reprendre l'intervention.`;
}

// ── Arrival Reminder (technician) ───────────────────────────────────
interface ArrivalReminderSmsData {
  reminderType: "half_time" | "five_minutes";
  remainingMinutes: number;
  targetTimeMinutes: number;
  address: string;
  city: string;
}

export function buildArrivalReminderSms(data: ArrivalReminderSmsData): string {
  if (data.reminderType === "half_time") {
    return `⏰ Rappel: Il vous reste ${data.remainingMinutes} min pour arriver chez le client (${data.address}, ${data.city}). Objectif: ${data.targetTimeMinutes} min.`;
  }
  return `🚨 URGENT: Plus que 5 min pour arriver chez le client! (${data.address}, ${data.city}). Le client vous attend.`;
}

// ── Verification Code ───────────────────────────────────────────────
interface VerificationCodeSmsData {
  code: string;
}

export function buildVerificationCodeSms(data: VerificationCodeSmsData): string {
  return `${PREFIX} Bonjour,\nVeuillez saisir le code suivant :\n${data.code}\npour lancer l'intervention.`;
}

// ── Admin resume intervention ──────────────────────────────────────
interface AdminResumeSmsData {
  trackingCode?: string | null;
}

export function buildAdminResumeSms(data: AdminResumeSmsData): string {
  const ref = data.trackingCode ? ` Ref: ${data.trackingCode}.` : "";
  return `${PREFIX} la suspension de l'intervention a été levée par l'administration.${ref} Vous pouvez reprendre l'intervention depuis votre espace.`;
}

// ── Affiliate Welcome (QR Code) ─────────────────────────────────────
interface AffiliateWelcomeSmsData {
  firstName: string;
  lastName: string;
  code: string;
  referralUrl: string;
}

export function buildAffiliateWelcomeSms(data: AffiliateWelcomeSmsData): string {
  return `${PREFIX} Bienvenue ${data.firstName} ${data.lastName} ! Votre code affilié Depan.Pro est ${data.code}. Ci-joint le QR code à partager aux clients.`;
}

// ── Technician Assigned to Scheduled Intervention (client) ──────────
interface TechnicianAssignedSmsData {
  clientFirstName: string;
  technicianFirstName: string;
  technicianLastName: string;
  scheduledAt: string; // ISO date
  city: string;
  trackingCode: string;
  trackingUrl: string;
}

export function buildTechnicianAssignedSms(data: TechnicianAssignedSmsData): string {
  const d = new Date(data.scheduledAt);
  const dateStr = d.toLocaleString("fr-FR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Paris",
  });
  return `${PREFIX} Bonjour ${data.clientFirstName}, ${data.technicianFirstName} ${data.technicianLastName} interviendra le ${dateStr} à ${data.city}. Ref: ${data.trackingCode}. Suivi: ${data.trackingUrl}`;
}

// ── Scheduled Reminder (technician, T-2h) ───────────────────────────
interface ScheduledReminderSmsData {
  technicianFirstName: string;
  interventionTitle: string;
  scheduledAt: string;
  address: string;
  city: string;
  postalCode: string;
  trackingCode: string;
}

export function buildScheduledReminderSms(data: ScheduledReminderSmsData): string {
  const d = new Date(data.scheduledAt);
  const timeStr = d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
  return `${PREFIX} Bonjour ${data.technicianFirstName}, votre intervention "${data.interventionTitle}" commence à ${timeStr}. ${data.address}, ${data.postalCode} ${data.city}. Préparez votre trajet. Ref: ${data.trackingCode}`;
}

// ── Intervention cancelled (technician) ────────────────────────────
interface InterventionCancelledTechnicianSmsData {
  categoryLabel: string;
  city: string;
  trackingCode?: string | null;
}

export function buildInterventionCancelledTechnicianSms(
  data: InterventionCancelledTechnicianSmsData,
): string {
  const ref = data.trackingCode ? ` Ref: ${data.trackingCode}.` : "";
  return `${PREFIX} Mission annulée - ${data.categoryLabel} à ${data.city}. Vous n’avez plus besoin d’intervenir.${ref}`;
}

// ── B2B qualification code (phone verification) ─────────────────────
interface B2bQualificationCodeSmsData {
  code: string;
}

export function buildB2bQualificationCodeSms(data: B2bQualificationCodeSmsData): string {
  return `${PREFIX} Votre code de vérification est ${data.code}. Valable 10 minutes. Ne le communiquez à personne.`;
}

// ── Payment link (admin/manager action) ─────────────────────────────
interface PaymentLinkSmsData {
  trackingCode: string;
  amountTtc?: number | null;
  paymentUrl: string;
}

export function buildPaymentLinkSms(data: PaymentLinkSmsData): string {
  const ref = data.trackingCode ? ` Ref: ${data.trackingCode}.` : "";
  const amount = typeof data.amountTtc === "number"
    ? ` Montant: ${data.amountTtc.toFixed(2)} €.`
    : "";
  return `${PREFIX} Votre lien de paiement sécurisé est prêt.${ref}${amount} Réglez ici: ${data.paymentUrl}`;
}
