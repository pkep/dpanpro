import { wrapInBaseLayout } from "./base-layout.ts";
import { notice, paragraph, signoff } from "./components.ts";

export interface InsuranceRenewalReminderData {
  firstName: string;
  insuranceExpiryDate: string;
  delayLabel: string;
  deactivationDate?: string | null;
  milestone:
    | "J30"
    | "J14"
    | "J2"
    | "EXPIRED_J1"
    | "EXPIRED_J10"
    | "EXPIRED_J15"
    | "DEACTIVATED"
    | "MANUAL";
  managerCopied: boolean;
  managerUrl: string;
  expired: boolean;
  deactivated?: boolean;
}

const SUBJECTS: Record<InsuranceRenewalReminderData["milestone"], string> = {
  J30: "Depan.Pro: Votre assurance expire dans 1 mois",
  J14: "Depan.Pro: Votre assurance expire dans 2 semaines",
  J2: "Depan.Pro: Votre assurance expire dans 2 jours",
  EXPIRED_J1: "Depan.Pro: Votre assurance a expiré",
  EXPIRED_J10: "Depan.Pro: Dernier rappel avant désactivation",
  EXPIRED_J15: "Depan.Pro: Votre compte sera désactivé demain",
  DEACTIVATED: "Depan.Pro: Votre compte a été désactivé",
  MANUAL: "Depan.Pro: Renouvellement de votre assurance",
};

const HEADERS: Record<InsuranceRenewalReminderData["milestone"], { title: string; subtitle: string }> = {
  J30: { title: "Votre assurance arrive à expiration", subtitle: "Expiration dans 1 mois" },
  J14: { title: "Votre assurance arrive à expiration", subtitle: "Expiration dans 2 semaines" },
  J2: { title: "Votre assurance arrive à expiration", subtitle: "Expiration dans 2 jours" },
  EXPIRED_J1: { title: "Action requise : assurance expirée", subtitle: "15 jours pour régulariser" },
  EXPIRED_J10: { title: "Action requise : assurance expirée", subtitle: "Dernier rappel" },
  EXPIRED_J15: { title: "Action requise : assurance expirée", subtitle: "Désactivation demain" },
  DEACTIVATED: { title: "Votre compte a été désactivé", subtitle: "Assurance non renouvelée" },
  MANUAL: { title: "Renouvellement de votre assurance", subtitle: "Assurance professionnelle" },
};

export function buildInsuranceRenewalReminderEmail(
  data: InsuranceRenewalReminderData,
): { subject: string; html: string } {
  const {
    firstName,
    insuranceExpiryDate,
    delayLabel,
    deactivationDate,
    milestone,
    managerCopied,
    managerUrl,
    expired,
    deactivated = false,
  } = data;

  const parts: string[] = [paragraph(`Bonjour ${firstName} !`)];

  if (!expired) {
    parts.push(
      paragraph(
        `Votre assurance professionnelle arrive à expiration dans <strong>${delayLabel}</strong>, le <strong>${insuranceExpiryDate}</strong>. Merci de transmettre votre nouvelle attestation à votre manager.`,
      ),
    );
  } else if (!deactivated) {
    const deadline =
      milestone === "EXPIRED_J15"
        ? "Dernier rappel : votre compte sera désactivé demain."
        : milestone === "EXPIRED_J10"
          ? `La désactivation est prévue le <strong>${deactivationDate ?? ""}</strong>.`
          : `Sans régularisation, votre compte sera désactivé le <strong>${deactivationDate ?? ""}</strong>.`;
    parts.push(
      paragraph(`Votre assurance professionnelle a expiré le <strong>${insuranceExpiryDate}</strong>.`),
      notice(deadline, "red", "Échéance"),
    );
  } else {
    parts.push(
      notice(
        "Votre compte a été désactivé car votre assurance professionnelle n’a pas été renouvelée. Contactez votre manager pour régulariser votre situation et réactiver votre compte.",
        "red",
        "Compte désactivé",
      ),
    );
  }

  if (managerCopied) {
    parts.push(
      notice(
        `Votre manager est en copie de ce message. Il peut mettre à jour la date d’assurance depuis <a href="${managerUrl}" style="color:#0C7356;font-weight:700;">l’espace techniciens</a>.`,
        "green",
      ),
    );
  }

  parts.push(signoff());

  return {
    subject: SUBJECTS[milestone],
    html: wrapInBaseLayout({
      headerTitle: HEADERS[milestone].title,
      headerSubtitle: HEADERS[milestone].subtitle,
      bodyContent: parts.join(""),
    }),
  };
}
