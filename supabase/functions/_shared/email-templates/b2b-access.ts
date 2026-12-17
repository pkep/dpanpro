import { wrapInBaseLayout } from "./base-layout.ts";
import { button, infoTable, notice, paragraph, signoff } from "./components.ts";

const B2B_LOGIN_URL = "https://b2b.depan.pro/b2b/auth";

export interface B2bAccessEmailData {
  firstName: string;
  email: string;
  tempPassword: string;
}

export function buildB2bAccountCreatedEmail(data: B2bAccessEmailData): { subject: string; html: string } {
  const { firstName, email, tempPassword } = data;
  const bodyContent = [
    paragraph(`Bonjour ${firstName},`),
    paragraph("Votre compte <strong>Partenaire B2B</strong> a été créé sur Depan.Pro. Vous pouvez maintenant accéder à votre espace partenaire."),
    infoTable([
      { label: "Email", value: email },
      { label: "Mot de passe temporaire", value: tempPassword },
    ]),
    notice(
      "Lors de votre première connexion, vous devrez changer ce mot de passe temporaire pour un mot de passe personnel.",
      "amber",
      "Important",
    ),
    button("Se connecter", B2B_LOGIN_URL),
    signoff(),
  ].join("");

  return {
    subject: "Depan.Pro: Votre compte partenaire B2B",
    html: wrapInBaseLayout({
      headerTitle: "Depan.Pro",
      headerSubtitle: "Votre compte partenaire B2B",
      bodyContent,
    }),
  };
}

export function buildB2bAccessReminderEmail(data: B2bAccessEmailData): { subject: string; html: string } {
  const { firstName, email, tempPassword } = data;
  const bodyContent = [
    paragraph(`Bonjour ${firstName},`),
    paragraph("Un nouveau mot de passe temporaire a été généré pour votre accès <strong>Partenaire B2B</strong> sur Depan.Pro. Votre ancien mot de passe ne fonctionne plus."),
    infoTable([
      { label: "Email", value: email },
      { label: "Mot de passe temporaire", value: tempPassword },
    ]),
    notice(
      "Lors de votre prochaine connexion, vous devrez changer ce mot de passe temporaire pour un mot de passe personnel.",
      "amber",
      "Important",
    ),
    button("Se connecter", B2B_LOGIN_URL),
    signoff(),
  ].join("");

  return {
    subject: "Depan.Pro: Votre accès partenaire B2B",
    html: wrapInBaseLayout({
      headerTitle: "Depan.Pro",
      headerSubtitle: "Votre accès partenaire B2B",
      bodyContent,
    }),
  };
}
