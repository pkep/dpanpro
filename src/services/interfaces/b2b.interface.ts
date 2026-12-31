/**
 * Espace B2B — partenaires entreprise (payeurs) et facturation mensuelle
 * groupée des interventions réalisées pour leurs clients.
 *
 * L'adresse d'intervention est portée par l'intervention elle-même (formulaire),
 * pas par une table de sites.
 */

import type { InterventionCategory, InterventionPriority } from '@/types/intervention.types';

export interface B2bPartner {
  id: string;
  companyName: string;
  siret: string | null;
  vatNumber: string | null;
  address: string | null;
  postalCode: string | null;
  city: string | null;
  contactLastname: string | null;
  contactFirstname: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  /** Compte de connexion B2B rattaché (null tant que l'accès n'est pas créé). */
  userId?: string | null;
  /** Compte de connexion actif (null si aucun compte rattaché). */
  userActive?: boolean | null;
  /** Le compte doit encore changer son mot de passe temporaire. */
  userMustChangePassword?: boolean | null;
  isActive: boolean;
  /** Entreprise de construction (BTP) : facturation en autoliquidation de TVA. */
  constructionCompany: boolean;
  /** Compte pro de démonstration : les demandes créées sont des interventions de test. */
  isTestAccount?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface B2bPartnerInput {
  companyName: string;
  siret?: string;
  vatNumber?: string;
  address?: string;
  postalCode?: string;
  city?: string;
  contactLastname?: string;
  contactFirstname?: string;
  contactPhone?: string;
  contactEmail?: string;
  isActive?: boolean;
  /** Entreprise de construction (BTP) : facturation en autoliquidation de TVA. */
  constructionCompany?: boolean;
  isTestAccount?: boolean;
}

export type B2bInvoiceStatus = 'draft' | 'sent' | 'paid' | 'cancelled';

export interface B2bInvoiceLineDetails {
  interventionDate?: string | null;
  externalRef?: string | null;
  address?: string | null;
  details?: string[];
  technicianName?: string | null;
  trackingCode?: string | null;
  perServiceInvoiceNumber?: string | null;
  category?: string | null;
  siteName?: string | null;
  interventionStatus?: string | null;
}

export interface B2bInvoiceLine {
  id: string;
  interventionId: string | null;
  label: string | null;
  amount: number;
  details?: B2bInvoiceLineDetails;
}

export interface B2bInvoice {
  id: string;
  partnerId: string;
  partnerName: string | null;
  number: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  status: B2bInvoiceStatus;
  totalHt: number;
  vatAmount: number;
  totalTtc: number;
  pdfUrl: string | null;
  sentAt?: string | null;
  paidAt?: string | null;
  createdAt?: string;
  dueDate?: string | null;
  interventionTypes?: string[];
  isPayable?: boolean;
  lines: B2bInvoiceLine[];
}

/** Intervention telle que vue par le portail partenaire (uniquement les siennes). */
export interface B2bPortalIntervention {
  id: string;
  createdAt: string;
  completedAt: string | null;
  trackingCode: string | null;
  category: string;
  status: string;
  title: string;
  description: string | null;
  address: string;
  city: string;
  postalCode: string;
  estimatedPrice: number | null;
  finalPrice: number | null;
  quotePdfUrl: string | null;
  /** Facture par intervention (générée à la finalisation). */
  invoicePdfUrl: string | null;
  b2bInvoiceId: string | null;
  b2bInvoiceNumber: string | null;
  b2bInvoicePdfUrl: string | null;
  clientFirstName: string | null;
  clientLastName: string | null;
  b2bOrderReference: string | null;
  b2bSiteId?: string | null;
  b2bSiteName?: string | null;
  b2bReport?: string | null;
  b2bNote?: string | null;
  b2bInvoiceStatus?: string | null;
  priority?: string | null;
  quoteSignedAt?: string | null;
  acceptedAt?: string | null;
  startedAt?: string | null;
  arrivedAt?: string | null;
}

export interface B2bPortalFilters {
  status?: string;
  search?: string;
  from?: string;
  to?: string;
}

export interface B2bInterventionInput {
  category: InterventionCategory;
  description?: string;
  address: string;
  city: string;
  postalCode: string;
  priority?: InterventionPriority;
  clientFirstName: string;
  clientLastName: string;
  clientPhone: string;
  clientEmail?: string;
  b2bOrderReference?: string;
  b2bSiteId?: string | null;
  photos?: string[];
  scheduledAt?: string | null;
  questionnaireAnswers?: string[];
  prixMin?: number | null;
  prixMax?: number | null;
}

export type B2bSiteType = 'building' | 'agency' | 'office';

export interface B2bSite {
  id: string;
  partnerId: string;
  name: string;
  type: B2bSiteType;
  details: string | null;
  address: string;
  postalCode: string | null;
  city: string | null;
  managerName: string;
  conciergeName: string | null;
  conciergePhone: string | null;
  isActive: boolean;
  interventionsCount12m?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface B2bSiteInput {
  name: string;
  type: B2bSiteType;
  details?: string;
  address: string;
  postalCode?: string;
  city?: string;
  managerName: string;
  conciergeName?: string;
  conciergePhone?: string;
  isActive?: boolean;
}

export interface B2bTimelineEntry {
  status: string;
  changedAt: string;
}

export interface B2bInterventionDetail {
  intervention: B2bPortalIntervention & {
    b2bInvoiceStatus?: string | null;
    b2bInvoiceDueDate?: string | null;
    b2bInvoiceTotalHt?: number | null;
    b2bInvoiceVatAmount?: number | null;
    b2bInvoiceTotalTtc?: number | null;
    b2bInvoicePeriodStart?: string | null;
    b2bInvoicePeriodEnd?: string | null;
  };
  timeline: B2bTimelineEntry[];
}

export interface B2bActivityPoint {
  weekLabel: string;
  weekStart: string;
  count: number;
}

export interface B2bDashboardData {
  activeInterventions: number;
  urgentToday: number;
  completedThisMonth: number;
  avgResponseMinutes: number | null;
  avgResponseDeltaMinutes: number | null;
  unpaidInvoicesAmount: number;
  unpaidInvoicesCount: number;
  committedAmountHt: number;
  committedDeltaPercent: number | null;
  activity: B2bActivityPoint[];
  latestInterventions: Array<{
    id: string;
    reference: string;
    title: string;
    city: string;
    status: string;
    createdAt: string;
    completedAt: string | null;
  }>;
  latestInvoices: Array<{
    id: string;
    number: string | null;
    periodStart: string | null;
    periodEnd: string | null;
    status: B2bInvoiceStatus;
    totalHt: number;
    totalTtc: number;
    dueDate: string | null;
  }>;
}

export type B2bNotificationAction = 'contact' | 'demo' | 'qualification';

export interface B2bNotificationRecipient {
  id: string;
  action: B2bNotificationAction;
  email: string;
  createdAt?: string;
}

export interface B2bSecuritySettings {
  contactEmail: string | null;
  resetEmailEnabled: boolean;
}

export interface B2bInvoicePaymentIntent {
  clientSecret: string;
  paymentIntentId: string;
  amount: number;
  currency: string;
}

export interface B2bAccessCredentials {
  userId: string;
  email: string;
  tempPassword: string;
}

/** Résultat de la génération batch des factures mensuelles B2B. */
export interface B2bMonthlyGenerationResult {
  generated: number;
  skipped: number;
  errors: Array<{ partner: string; reason: string }>;
  details?: Array<{
    partner: string;
    status: 'generated' | 'skipped' | 'error';
    reason?: string;
  }>;
}

export interface B2bTestIntervention {
  id: string;
  reference: string;
  partnerId: string;
  partnerName?: string | null;
  createdBy?: string | null;
  category: string;
  title: string;
  description: string | null;
  address: string;
  postalCode: string;
  city: string;
  clientFirstName: string;
  clientLastName: string;
  clientPhone: string;
  clientEmail: string | null;
  b2bOrderReference: string | null;
  b2bSiteId: string | null;
  b2bSiteName: string | null;
  priority: string | null;
  scheduledAt: string | null;
  photos: string[];
  questionnaireAnswers: string[];
  prixMin: number | null;
  prixMax: number | null;
  payload: Record<string, unknown>;
  createdAt: string;
}


export interface B2bMarginCandidate {
  interventionId: string;
  trackingCode: string | null;
  b2bOrderReference: string | null;
  category: string | null;
  completedAt: string | null;
  finalPrice: number | null;
  vatRate: number;
  baseHt: number;
  marginHt: number;
  marginDefined: boolean;
  billedHt: number;
  vatAmount: number;
  totalTtc: number;
}

export interface B2bPartnerMarginCandidates {
  partnerId: string;
  partnerName: string;
  unmarginedCount: number;
  interventions: B2bMarginCandidate[];
}

export interface B2bMarginUpdateItem {
  interventionId: string;
  marginHt: number;
  reason?: string;
}

export interface IB2bService {
  // Partenaires
  getPartners(search?: string): Promise<B2bPartner[]>;
  getPartner(id: string): Promise<B2bPartner>;
  createPartner(input: B2bPartnerInput): Promise<B2bPartner>;
  updatePartner(id: string, input: B2bPartnerInput): Promise<B2bPartner>;
  deletePartner(id: string): Promise<void>;

  // Factures mensuelles
  getInvoices(partnerId?: string, month?: string): Promise<B2bInvoice[]>;
  getInvoice(id: string): Promise<B2bInvoice>;
  /** Interventions B2B terminées non facturées du mois, groupées par partenaire (marges admin). */
  getMarginCandidates(month: string): Promise<B2bPartnerMarginCandidates[]>;
  /** Définit en lot les marges HT B2B d'interventions finalisées non facturées. */
  setB2bMargins(items: B2bMarginUpdateItem[]): Promise<void>;
  /** Génère les factures mensuelles de tous les partenaires actifs pour un mois (AAAA-MM). */
  generateMonthlyInvoices(month: string): Promise<B2bMonthlyGenerationResult>;
  /** Aperçu transitoire (aucune persistance) du PDF de la facture du mois pour un partenaire. */
  previewInvoicePdf(partnerId: string, month: string): Promise<{ pdfBase64: string; filename: string }>;
  /** PDF d'une facture déjà générée (régénéré depuis la facture et ses lignes). */
  getInvoicePdf(invoiceId: string): Promise<{ pdfBase64: string; filename: string }>;
  /** Reprend toutes les interventions de la période (liées ou non), recalcule la facture, force TVA 0 / TTC = HT et remplace le PDF stocké. */
  regenerateInvoicePdf(invoiceId: string): Promise<{ pdfBase64: string; filename: string }>;
  sendInvoice(id: string): Promise<B2bInvoice>;
  sendInvoices(month: string): Promise<{ sent: number }>;
  markInvoicePaid(id: string): Promise<B2bInvoice>;
  cancelInvoice(id: string): Promise<B2bInvoice>;

  // Portail partenaire (compte connecté)
  getMyPartner(userId: string): Promise<B2bPartner | null>;
  getMyInterventions(userId: string, filters?: B2bPortalFilters): Promise<B2bPortalIntervention[]>;
  getMyInvoices(userId: string): Promise<B2bInvoice[]>;
  createMyIntervention(userId: string, input: B2bInterventionInput): Promise<B2bPortalIntervention>;
  /** Admin/manager : crée le compte de connexion du partenaire (email = contact_email). */
  createAccess(partner: B2bPartner, createdBy?: string): Promise<B2bAccessCredentials>;
  /** Admin/manager : renvoie l'email de connexion B2B (nouveau mot de passe temporaire). */
  resendAccess(partner: B2bPartner): Promise<{ email: string }>;

  // Portail connecté — dashboard, détail, sites, paiement, sécurité
  getMyDashboard(): Promise<B2bDashboardData>;
  getMyInterventionDetail(interventionId: string): Promise<B2bInterventionDetail>;
  updateMyInterventionNote(interventionId: string, note: string): Promise<B2bInterventionDetail>;
  getMySites(userId: string): Promise<B2bSite[]>;
  getSitesByPartner(partnerId: string): Promise<B2bSite[]>;
  createMySite(userId: string, input: B2bSiteInput): Promise<B2bSite>;
  updateMySite(userId: string, id: string, input: B2bSiteInput): Promise<B2bSite>;
  deleteMySite(userId: string, id: string): Promise<void>;
  createInvoicePaymentIntent(invoiceId: string): Promise<B2bInvoicePaymentIntent>;
  confirmInvoicePayment(invoiceId: string, paymentIntentId: string): Promise<{ paid: boolean; paidAt?: string }>;
  getMySecuritySettings(): Promise<B2bSecuritySettings>;
  toggleResetEmail(enabled: boolean): Promise<B2bSecuritySettings>;
  requestEmailChange(newEmail: string): Promise<{ sent: boolean; expiresAt: string }>;
  confirmEmailChange(code: string): Promise<{ contactEmail: string }>;

  // Admin/manager — destinataires emails internes B2B
  getNotificationRecipients(): Promise<B2bNotificationRecipient[]>;
  addNotificationRecipient(action: B2bNotificationAction, email: string): Promise<B2bNotificationRecipient>;
  updateNotificationRecipient(id: string, email: string): Promise<B2bNotificationRecipient>;
  deleteNotificationRecipient(id: string): Promise<void>;

  // Compte pro de test / interventions de test (démonstration)
  createMyTestIntervention(
    userId: string,
    input: B2bInterventionInput,
  ): Promise<{ id: string; reference: string; createdAt: string }>;
  getMyTestInterventions(userId: string): Promise<B2bTestIntervention[]>;
  getMyTestIntervention(userId: string, id: string): Promise<B2bTestIntervention>;
  getTestInterventions(filters?: {
    search?: string;
    partnerId?: string;
    category?: string;
  }): Promise<B2bTestIntervention[]>;
  deleteTestIntervention(id: string): Promise<void>;

  // Admin/manager — onglet Prospects (demandes de qualification)
  getQualificationRequests(): Promise<B2bQualificationRequest[]>;
  approveQualificationRequest(id: string, partner: B2bPartnerInput): Promise<B2bAccessCredentials & { partnerId: string }>;
  rejectQualificationRequest(id: string, reason: string): Promise<void>;
  resendQualificationRequestEmail(id: string): Promise<{ sent: boolean; resendAvailableAt: string }>;
}

export interface B2bDemoConfig {
  enabled: boolean;
  calendlyUrl: string | null;
}

export interface B2bDemoStatus {
  reference: string;
  status: string;
  scheduledAt: string | null;
  scheduledTimezone: string | null;
  calendarUrl: string | null;
  format: string;
  firstName?: string;
}

export interface B2bContactSubmission {
  requestType: string;
  firstName: string;
  lastName: string;
  company?: string;
  email: string;
  phone?: string;
  message: string;
  consent: boolean;
}

export interface B2bDemoSubmission {
  firstName: string;
  lastName: string;
  company: string;
  email: string;
  phone?: string;
  siret: string;
  teamSize?: string;
  format: 'visio' | 'site' | 'telephone';
  objectives: string;
  consent: boolean;
  startTime?: string;
  timezone?: string;
}

export interface B2bDemoAvailabilitySlot {
  startTime: string;
  schedulingUrl?: string;
}

export interface B2bDemoAvailability {
  enabled: boolean;
  eventTypeName: string | null;
  durationMinutes: number;
  slots: B2bDemoAvailabilitySlot[];
}

export type B2bActivityType =
  | 'insurance'
  | 'condominium_manager'
  | 'concierge_services'
  | 'property_manager'
  | 'other';

export type B2bManagedSitesCount = '1' | '2_at_10' | '11_at_50' | '50_and_more';

export type B2bQualificationStatus =
  | 'code_sent'
  | 'code_verified'
  | 'email_verified'
  | 'pending_review'
  | 'approved'
  | 'rejected'
  | 'expired';

export interface B2bQualificationSubmission {
  siret: string;
  companyName: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  consent: boolean;
  website?: string;
}

export interface B2bQualificationSubmitResult {
  reference: string;
  phone: string;
  status: B2bQualificationStatus;
  resendAvailableAt: string | null;
}

export interface B2bQualificationStatusData {
  reference: string;
  status: B2bQualificationStatus;
  companyName: string | null;
  companyCity: string | null;
  siret: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  activityType: B2bActivityType | null;
  managedSitesCount: B2bManagedSitesCount | null;
  resendAvailableAt: string | null;
  rejectionReason?: string | null;
}

export interface B2bQualificationRequest {
  id: string;
  reference: string;
  firstName: string;
  lastName: string;
  fullName: string;
  siret: string;
  companyName: string | null;
  companyCity: string | null;
  companyPostalCode: string | null;
  phone: string;
  email: string;
  activityType: B2bActivityType | null;
  managedSitesCount: B2bManagedSitesCount | null;
  status: B2bQualificationStatus;
  verifiedAt: string | null;
  codeVerifiedAt: string | null;
  profileCompletedAt: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
  resendAvailableAt: string | null;
}

export interface IB2bPublicService {
  submitContact(input: B2bContactSubmission): Promise<{ reference: string }>;
  submitDemo(input: B2bDemoSubmission): Promise<{
    reference: string;
    schedulingRequired: boolean;
    calendlyUrl: string | null;
    status?: string;
    scheduledAt?: string | null;
    scheduledTimezone?: string | null;
    calendarUrl?: string | null;
  }>;
  getDemoConfig(): Promise<B2bDemoConfig>;
  getDemoAvailability(): Promise<B2bDemoAvailability>;
  getDemoStatus(reference: string): Promise<B2bDemoStatus>;

  submitQualification(input: B2bQualificationSubmission): Promise<B2bQualificationSubmitResult>;
  resendQualificationCode(input: { reference: string }): Promise<{ sent: boolean; resendAvailableAt: string }>;
  verifyQualificationCode(input: { reference: string; code: string }): Promise<{
    verified: boolean;
    emailSent: boolean;
    resendAvailableAt: string;
  }>;
  resendQualificationEmail(input: { reference: string }): Promise<{ sent: boolean; resendAvailableAt: string }>;
  verifyQualificationLink(input: { token: string }): Promise<{
    verified: boolean;
    reference: string;
    profileToken: string;
  }>;
  getQualificationStatus(input: { reference: string; token?: string }): Promise<B2bQualificationStatusData>;
  completeQualificationProfile(input: {
    profileToken: string;
    activityType: B2bActivityType;
    managedSitesCount: B2bManagedSitesCount;
  }): Promise<{ status: 'pending_review' }>;
  updateQualificationProfile(input: {
    profileToken: string;
    activityType: B2bActivityType;
    managedSitesCount: B2bManagedSitesCount;
  }): Promise<{ status: 'pending_review' }>;
}
