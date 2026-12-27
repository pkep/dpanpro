import type { InterventionCategory, InterventionPriority } from '@/types/intervention.types';

export type AdminQuoteStatus = 'draft' | 'sent' | 'promoted' | 'cancelled';
export type AdminQuoteBillingType = 'client' | 'b2b';
export type AdminQuoteLineType = 'displacement' | 'security' | 'repair' | 'equipment' | 'service' | 'other';
export type AdminQuoteCategory = InterventionCategory | 'other';

export interface AdminQuoteLine {
  id: string;
  lineType: AdminQuoteLineType;
  label: string;
  description: string | null;
  basePrice: number;
  multiplier: number;
  calculatedPrice: number;
  displayOrder: number;
}

export interface AdminQuote {
  id: string;
  reference: string;
  status: AdminQuoteStatus;

  clientId: string | null;
  billingType: AdminQuoteBillingType;
  b2bPartnerId: string | null;
  clientFirstName: string | null;
  clientLastName: string | null;
  clientEmail: string | null;
  clientPhone: string | null;
  companyName: string | null;
  siret: string | null;
  vatNumber: string | null;
  address: string | null;
  postalCode: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;

  category: AdminQuoteCategory;
  title: string;
  description: string | null;
  priority: InterventionPriority;
  technicianId: string | null;

  currency: string;
  vatRate: number;
  totalHt: number;
  vatAmount: number;
  totalTtc: number;
  validUntil: string | null;
  clientNotes: string | null;
  notes: string | null;
  paymentTerms: string | null;
  questionnaireAnswers: string[];
  extraEmails: string[];

  sentAt: string | null;
  promotedAt: string | null;
  promotedInterventionId: string | null;
  createdAt: string;
  updatedAt: string | null;
  lines: AdminQuoteLine[];
}

export interface AdminQuoteLineInput {
  lineType: AdminQuoteLineType;
  label: string;
  description?: string;
  basePrice: number;
  multiplier: number;
}

export interface AdminQuoteInput {
  clientId?: string | null;
  billingType?: AdminQuoteBillingType;
  b2bPartnerId?: string | null;
  clientFirstName?: string;
  clientLastName?: string;
  clientEmail?: string;
  clientPhone?: string;
  companyName?: string;
  siret?: string;
  vatNumber?: string;
  address?: string;
  postalCode?: string;
  city?: string;
  latitude?: number | null;
  longitude?: number | null;
  category: AdminQuoteCategory;
  title: string;
  description?: string;
  priority?: InterventionPriority;
  technicianId?: string | null;
  validUntil?: string | null;
  clientNotes?: string;
  notes?: string;
  paymentTerms?: string;
  questionnaireAnswers?: string[];
  /** Taux TVA (B2B uniquement : 0 ou 20). */
  vatRate?: number | null;
  /** Destinataires supplémentaires (CC, max 3). */
  extraEmails?: string[];
  lines: AdminQuoteLineInput[];
}

export interface AdminQuotePromoteInput {
  scheduledAt?: string | null;
  technicianId?: string | null;
  b2bOrderReference?: string | null;
}

export interface AdminQuoteFilters {
  search?: string;
  status?: AdminQuoteStatus | 'all';
  from?: string;
  to?: string;
  technicianId?: string;
}

export interface IAdminQuotesService {
  listQuotes(filters?: AdminQuoteFilters): Promise<AdminQuote[]>;
  getQuote(id: string): Promise<AdminQuote>;
  createQuote(input: AdminQuoteInput): Promise<AdminQuote>;
  updateQuote(id: string, input: AdminQuoteInput): Promise<AdminQuote>;
  deleteQuote(id: string): Promise<void>;
  cancelQuote(id: string): Promise<AdminQuote>;
  getQuotePdf(id: string): Promise<{ pdfBase64: string; filename: string }>;
  sendQuote(id: string): Promise<AdminQuote>;
  promoteQuote(id: string, input: AdminQuotePromoteInput): Promise<{ interventionId: string; trackingCode?: string; status?: string }>;
}
