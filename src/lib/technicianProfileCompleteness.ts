/**
 * "Profil technicien complet" — miroir de gateway `TechnicianProfileCompleteness.java`.
 *
 * Champs obligatoires (*) : prénom, nom, photo, mot de passe valide, IBAN, BIC,
 * date d’expiration de l’assurance.
 * Champs facultatifs mais signalés : titulaire du compte, nom de la banque.
 *
 * Le gateway calcule les champs manquants (`missingProfileFields` sur GET /users?role=technician,
 * `GET /users/technicians/incomplete-profiles`). L'implémentation Supabase les calcule ici,
 * côté client, avec la même règle.
 */

export const TECHNICIAN_PROFILE_FIELDS = [
  'firstName',
  'lastName',
  'avatar',
  'password',
  'insuranceExpiryDate',
  'iban',
  'bic',
  'bankAccountHolder',
  'bankName',
] as const;

export type TechnicianProfileField = (typeof TECHNICIAN_PROFILE_FIELDS)[number];

export const REQUIRED_TECHNICIAN_PROFILE_FIELDS: ReadonlySet<string> = new Set<TechnicianProfileField>([
  'firstName',
  'lastName',
  'avatar',
  'password',
  'iban',
  'bic',
  'insuranceExpiryDate',
]);

/** Valeur sentinelle historique de password_hash : compte créé sans mot de passe. */
export const PENDING_PASSWORD_RESET = 'PENDING_PASSWORD_RESET';

export const TECHNICIAN_PROFILE_FIELD_LABELS: Record<TechnicianProfileField, string> = {
  firstName: 'Prénom',
  lastName: 'Nom',
  avatar: 'Photo de profil',
  password: 'Mot de passe défini',
  iban: 'IBAN',
  bic: 'BIC',
  bankAccountHolder: 'Titulaire du compte',
  bankName: 'Nom de la banque',
  insuranceExpiryDate: 'Date d’expiration de l’assurance',
};

export function isProfileFieldRequired(field: string): boolean {
  return REQUIRED_TECHNICIAN_PROFILE_FIELDS.has(field);
}

/** Label lisible, suffixé d'un « * » pour les champs obligatoires ; clé brute pour une valeur inconnue. */
export function profileFieldLabel(field: string, opts: { asterisk?: boolean } = { asterisk: true }): string {
  const base = (TECHNICIAN_PROFILE_FIELD_LABELS as Record<string, string>)[field] ?? field;
  return opts.asterisk !== false && isProfileFieldRequired(field) ? `${base} *` : base;
}

/** Sous-ensemble obligatoire d'une liste de champs manquants. */
export function missingRequiredFields(missing: readonly string[] | null | undefined): string[] {
  return (missing ?? []).filter(isProfileFieldRequired);
}

/** Profil complet = aucun champ obligatoire manquant. */
export function isProfileComplete(missing: readonly string[] | null | undefined): boolean {
  return missingRequiredFields(missing).length === 0;
}

export interface IncompleteTechnicianProfile {
  id: string;
  firstName: string | null;
  lastName: string | null;
  email: string;
  avatarUrl?: string | null;
  /** Tous les champs manquants (obligatoires et facultatifs). */
  missingFields: string[];
}

export interface TechnicianProfileInputs {
  firstName?: string | null;
  lastName?: string | null;
  avatarUrl?: string | null;
  /** Hash stocké en base ; vide ou PENDING_PASSWORD_RESET = mot de passe non défini. */
  passwordHash?: string | null;
  bankAccountHolder?: string | null;
  bankName?: string | null;
  iban?: string | null;
  bic?: string | null;
  insuranceExpiryDate?: string | null;
  /** false quand aucune candidature (partner_applications) n'existe → toutes les infos bancaires manquent. */
  hasApplication?: boolean;
}

const blank = (v: string | null | undefined) => !v || v.trim() === '';

export function hasValidPassword(passwordHash: string | null | undefined): boolean {
  return !blank(passwordHash) && passwordHash!.trim().toUpperCase() !== PENDING_PASSWORD_RESET;
}

/** Même règle que `TechnicianProfileCompleteness.missingFields` (gateway), même ordre. */
export function computeMissingProfileFields(t: TechnicianProfileInputs): TechnicianProfileField[] {
  const missing: TechnicianProfileField[] = [];
  if (blank(t.firstName)) missing.push('firstName');
  if (blank(t.lastName)) missing.push('lastName');
  if (blank(t.avatarUrl)) missing.push('avatar');
  if (!hasValidPassword(t.passwordHash)) missing.push('password');
  if (blank(t.insuranceExpiryDate)) missing.push('insuranceExpiryDate');
  if (t.hasApplication === false) {
    missing.push('iban', 'bic', 'bankAccountHolder', 'bankName');
  } else {
    if (blank(t.iban)) missing.push('iban');
    if (blank(t.bic)) missing.push('bic');
    if (blank(t.bankAccountHolder)) missing.push('bankAccountHolder');
    if (blank(t.bankName)) missing.push('bankName');
  }
  return missing;
}

export function technicianDisplayName(t: { firstName?: string | null; lastName?: string | null; email?: string }): string {
  const name = `${t.firstName ?? ''} ${t.lastName ?? ''}`.trim();
  return name || t.email || '—';
}
