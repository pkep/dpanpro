export interface PublicPagePreload {
  href: string;
  imagesrcset?: string;
  imagesizes?: string;
}

export interface PublicPageMeta {
  title: string;
  description: string;
  canonicalPath: string;
  robots?: string;
  image?: string;
  preload?: PublicPagePreload[];
}

const DEFAULT_IMAGE = '/og-image.jpg';
const DEFAULT_ROBOTS = 'index, follow, max-image-preview:large';

export const PUBLIC_PAGE_META: Record<string, PublicPageMeta> = {
  '/': {
    title: "Dépan.Pro | Dépannage d'urgence jour et nuit - Serrurier, Plombier, Électricien",
    description:
      "Dépan.Pro (DepanPro) : dépannage d'urgence jour et nuit près de chez vous. Serrurerie, plomberie, électricité, vitrerie, chauffage, climatisation. Intervention rapide.",
    canonicalPath: '/',
    robots: DEFAULT_ROBOTS,
    image: DEFAULT_IMAGE,
    preload: [
      {
        href: '/images/optimized/plombier-Paris-1600.avif',
        imagesrcset:
          '/images/optimized/plombier-Paris-480.avif 480w, /images/optimized/plombier-Paris-960.avif 960w, /images/optimized/plombier-Paris-1600.avif 1600w',
        imagesizes: '100vw',
      },
    ],
  },
  '/comprendre-nos-tarifs': {
    title: 'Comprendre nos tarifs | Dépan.Pro',
    description:
      "Tarifs clairs et transparents pour vos dépannages d'urgence : déplacement, main-d'œuvre, pièces et devis avant intervention.",
    canonicalPath: '/comprendre-nos-tarifs',
    robots: DEFAULT_ROBOTS,
    image: DEFAULT_IMAGE,
  },
  '/blog': {
    title: 'Blog Dépan.Pro | Conseils et guides dépannage',
    description:
      "Conseils pratiques, guides et actualités Dépan.Pro : serrurerie, plomberie, électricité, chauffage et gestion des urgences.",
    canonicalPath: '/blog',
    robots: DEFAULT_ROBOTS,
    image: DEFAULT_IMAGE,
  },
  '/contact': {
    title: 'Contacter Dépan.Pro | Dépannage d’urgence jour et nuit',
    description:
      "Contactez Dépan.Pro pour une intervention d'urgence ou une demande d'information. Une équipe disponible jour et nuit.",
    canonicalPath: '/contact',
    robots: DEFAULT_ROBOTS,
    image: DEFAULT_IMAGE,
  },
  '/devenir-partenaire': {
    title: 'Devenir partenaire technicien | Dépan.Pro',
    description:
      "Rejoignez le réseau Dépan.Pro : missions d'urgence, artisans qualifiés, accompagnement et développement de votre activité.",
    canonicalPath: '/devenir-partenaire',
    robots: DEFAULT_ROBOTS,
    image: DEFAULT_IMAGE,
  },
  '/mentions-legales': {
    title: 'Mentions légales | Dépan.Pro',
    description:
      "Mentions légales de Dépan.Pro : éditeur, hébergement, propriété intellectuelle et informations légales.",
    canonicalPath: '/mentions-legales',
    robots: DEFAULT_ROBOTS,
    image: DEFAULT_IMAGE,
  },
  '/cgu': {
    title: "Conditions générales d'utilisation | Dépan.Pro",
    description:
      "Conditions générales d'utilisation du service Dépan.Pro : accès, compte, interventions, paiement et responsabilités.",
    canonicalPath: '/cgu',
    robots: DEFAULT_ROBOTS,
    image: DEFAULT_IMAGE,
  },
  '/politique-de-confidentialite': {
    title: 'Politique de confidentialité | Dépan.Pro',
    description:
      "Politique de confidentialité de Dépan.Pro : données collectées, finalités, durées de conservation et droits RGPD.",
    canonicalPath: '/politique-de-confidentialite',
    robots: DEFAULT_ROBOTS,
    image: DEFAULT_IMAGE,
  },
  '/b2b/devenir-client': {
    title: 'Ouvrir un compte Pro | Dépan.Pro B2B',
    description:
      "Ouvrez votre compte Pro Dépan.Pro : interventions pour vos clients ou vos sites, suivi en temps réel et facturation mensuelle.",
    canonicalPath: '/b2b/devenir-client',
    robots: DEFAULT_ROBOTS,
    image: DEFAULT_IMAGE,
  },
  '/b2b/devenir-client/code': {
    title: 'Code de vérification | Dépan.Pro B2B',
    description: 'Vérification de votre numéro de téléphone.',
    canonicalPath: '/b2b/devenir-client/code',
    robots: 'noindex, nofollow',
  },
  '/b2b/devenir-client/verification': {
    title: 'Vérification e-mail | Dépan.Pro B2B',
    description: 'Vérification de votre adresse e-mail professionnelle.',
    canonicalPath: '/b2b/devenir-client/verification',
    robots: 'noindex, nofollow',
  },
  '/b2b/devenir-client/profil': {
    title: 'Profil société | Dépan.Pro B2B',
    description: 'Complétez le profil de votre société.',
    canonicalPath: '/b2b/devenir-client/profil',
    robots: 'noindex, nofollow',
  },
  '/b2b/devenir-client/confirmation': {
    title: 'Demande envoyée | Dépan.Pro B2B',
    description: 'Votre demande de compte partenaire est envoyée.',
    canonicalPath: '/b2b/devenir-client/confirmation',
    robots: 'noindex, nofollow',
  },
  '/politique-cookies': {
    title: 'Politique cookies | Dépan.Pro',
    description:
      "Politique cookies de Dépan.Pro : cookies analytiques, marketing, consentement et gestion des préférences.",
    canonicalPath: '/politique-cookies',
    robots: DEFAULT_ROBOTS,
    image: DEFAULT_IMAGE,
  },
};

export function getPublicPageMeta(path: string): PublicPageMeta | null {
  const normalized = path.split('?')[0].replace(/\/+$/, '') || '/';
  return PUBLIC_PAGE_META[normalized] ?? null;
}
