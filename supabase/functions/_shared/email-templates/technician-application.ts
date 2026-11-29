/**
 * Template: Technician Application Response Email
 * Used by: notify-technician-application
 *
 * Actions:
 *  - qualification : candidature acceptée, le technicien doit activer son compte et compléter son profil
 *  - approved / activated : profil validé, le technicien peut prendre des missions
 *  - rejected : candidature refusée
 */
import { wrapInBaseLayout } from "./base-layout.ts";

type TechnicianApplicationAction = "approved" | "rejected" | "qualification" | "activated";

interface TechnicianApplicationTemplateData {
  firstName: string;
  action: TechnicianApplicationAction;
  reason?: string;
  /** Lien d'activation (token email de vérification) — étape « qualification ». */
  activationUrl?: string;
  /** Lien de connexion à l'espace technicien — étapes « approved / activated ». */
  loginUrl?: string;
}

/** Phrase de bienvenue commune aux emails « accepté ». */
const WELCOME_FOOTER = `
      <p style="font-size: 14px; color: #6b7280;">
        Bienvenue dans l'équipe Depan.Pro ! Nous sommes impatients de travailler avec vous.
      </p>`;

/** Lien de secours (si le bouton ne fonctionne pas). */
function activationFallback(url?: string): string {
  if (!url) return "";
  return `
      <p style="margin: 20px 0 8px; color: #9ca3af; font-size: 13px; text-align: center;">
        Si le bouton ne fonctionne pas, copiez-collez ce lien dans votre navigateur :
      </p>
      <p style="margin: 0 0 24px; color: #6b7280; font-size: 12px; text-align: center; word-break: break-all;">
        ${url}
      </p>
      `;
}

const GREEN_BOX_OPEN =
  '<div style="background: #f0fdf4; border-left: 4px solid #22c55e; padding: 20px; border-radius: 0 8px 8px 0; margin: 20px 0;">';

function greenButton(href: string | undefined, label: string): string {
  return `
        <div style="text-align: center; margin: 24px 0;">
          <a href="${href}" style="display: inline-block; background: #16a34a; color: #ffffff; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">
            ${label}
          </a>
        </div>`;
}

export function buildTechnicianApplicationEmailHtml(data: TechnicianApplicationTemplateData): {
  subject: string;
  html: string;
} {
  const { firstName, action, reason, activationUrl, loginUrl } = data;

  // ── Qualification : activer le compte puis compléter le profil ────────────
  if (action === "qualification") {
    const bodyContent = `
      <p style="font-size: 16px; color: #374151; margin-bottom: 20px;">
        Nous avons le plaisir de vous informer que votre candidature pour devenir technicien partenaire chez <strong>Depan.Pro</strong> a été acceptée !
      </p>
      
      ${GREEN_BOX_OPEN}
        <h2 style="margin: 0 0 12px 0; color: #1f2937; font-size: 18px;">Encore un petit effort</h2>
        <p style="color: #4b5563; margin: 0 0 16px 0;">
          Pour finaliser votre inscription et accéder à votre espace technicien, <br>
          <b>Etape 1</b> : Veuillez activer votre compte en cliquant sur le bouton ci-dessous, <br>
          <b>Etape 2 :</b> Initialiser votre mot de passe en faisant mot de passe oublié, <br>
          <b>Etape 3 :</b> Renseigner les informations manquantes, photo, informations bancaires
        </p>
        ${greenButton(activationUrl, "Activer mon compte")}
      </div>
      
      <div style="background: #fffbeb; border-left: 4px solid #f59e0b; padding: 16px; border-radius: 0 8px 8px 0; margin: 20px 0;">
        <p style="margin: 0; color: #92400e; font-size: 14px;">
          <strong>Important :</strong> Ce lien est valable <strong>15 minutes</strong>. Passé ce délai, vous devrez contacter le support pour obtenir un nouveau lien.
        </p>
      </div>

      <h3 style="margin: 24px 0 12px 0; color: #1f2937; font-size: 16px;">Après activation :</h3>
      <ul style="color: #4b5563; padding-left: 20px; margin: 0;">
        <li style="margin-bottom: 10px;">Connectez-vous à votre espace technicien avec vos identifiants</li>
        <li style="margin-bottom: 10px;">Complétez votre profil si nécessaire</li>
        <li style="margin-bottom: 10px;">Activez vos disponibilités pour recevoir des missions</li>
        <li>Vous recevrez des notifications dès qu'une mission sera disponible dans votre zone</li>
      </ul>

      ${activationFallback(activationUrl)}
      ${WELCOME_FOOTER}
    `;

    return {
      subject: "Depan.Pro : Votre candidature a été acceptée 🎉 - Encore un petit effort",
      html: wrapInBaseLayout({
        headerTitle: `🎉 Félicitations ${firstName} !`,
        headerBgGradient: "linear-gradient(135deg, #22c55e, #16a34a)",
        bodyContent,
      }),
    };
  }

  // ── Approved / activated : le technicien peut prendre des missions ────────
  if (action === "approved" || action === "activated") {
    const bodyContent = `
      <p style="font-size: 16px; color: #374151; margin-bottom: 20px;">
        Vous êtes désormais actif sur la plateforme <strong>Depan.Pro</strong> !
      </p>
      
      ${GREEN_BOX_OPEN}
        <p style="color: #4b5563; margin: 0 0 16px 0;">
          Vous allez recevoir des interventions, <br>
          <b>Etape 1</b> : Vous recevez un sms pour une intervention <br>
          <b>Etape 2 :</b> Acceptez l'intervention et le tour est joué !
        </p>
        ${greenButton(loginUrl, "Se connecter à mon compte")}
      </div>
      
      ${WELCOME_FOOTER}
    `;

    return {
      subject: "Depan.Pro : Vous pouvez désormais prendre des missions 🎉",
      html: wrapInBaseLayout({
        headerTitle: `🎉 Félicitations ${firstName} !`,
        headerBgGradient: "linear-gradient(135deg, #22c55e, #16a34a)",
        bodyContent,
      }),
    };
  }

  // ── Rejected ──────────────────────────────────────────────────────────────
  const bodyContent = `
    <p style="font-size: 16px; color: #374151; margin-bottom: 20px;">
      Nous vous remercions pour l'intérêt que vous portez à <strong>Depan.Pro</strong> et pour le temps consacré à votre candidature.
    </p>
    
    <p style="font-size: 16px; color: #374151; margin-bottom: 20px;">
      Après examen attentif de votre dossier, nous avons le regret de vous informer que nous ne pouvons pas donner suite à votre candidature pour le moment.
    </p>
    
    ${
      reason
        ? `
      <div style="background: #fffbeb; border-left: 4px solid #f59e0b; padding: 20px; border-radius: 0 8px 8px 0; margin: 20px 0;">
        <p style="margin: 0; color: #4b5563; font-style: italic;">"${reason}"</p>
      </div>
    `
        : ""
    }
    
    <p style="font-size: 14px; color: #6b7280;">
      Cette décision ne préjuge en rien de vos compétences. N'hésitez pas à nous recontacter ultérieurement si votre situation évolue.
    </p>
    <p style="font-size: 14px; color: #6b7280;">
      Nous vous souhaitons bonne continuation dans vos projets professionnels.
    </p>
  `;

  return {
    subject: "Depan.Pro : Réponse à votre candidature",
    html: wrapInBaseLayout({
      headerTitle: `Bonjour ${firstName}`,
      headerBgColor: "#64748b",
      bodyContent,
    }),
  };
}
