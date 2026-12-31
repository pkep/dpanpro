import { springHttp } from './http-client';
import type {
  IB2bService, B2bPartner, B2bPartnerInput, B2bInvoice,
  B2bPortalIntervention, B2bPortalFilters, B2bInterventionInput, B2bAccessCredentials,
  B2bMonthlyGenerationResult, B2bSite, B2bSiteInput, B2bDashboardData,
  B2bInterventionDetail, B2bSecuritySettings, B2bInvoicePaymentIntent,
  B2bNotificationRecipient, B2bNotificationAction, B2bQualificationRequest, B2bTestIntervention,
  B2bPartnerMarginCandidates, B2bMarginUpdateItem,
} from '@/services/interfaces/b2b.interface';

export class SpringB2bService implements IB2bService {
  getPartners(search?: string): Promise<B2bPartner[]> {
    return springHttp.get<B2bPartner[]>('/b2b-partners', search ? { search } : undefined);
  }

  getPartner(id: string): Promise<B2bPartner> {
    return springHttp.get<B2bPartner>(`/b2b-partners/${id}`);
  }

  createPartner(input: B2bPartnerInput): Promise<B2bPartner> {
    return springHttp.post<B2bPartner>('/b2b-partners', input);
  }

  updatePartner(id: string, input: B2bPartnerInput): Promise<B2bPartner> {
    return springHttp.put<B2bPartner>(`/b2b-partners/${id}`, input);
  }

  async deletePartner(id: string): Promise<void> {
    await springHttp.delete(`/b2b-partners/${id}`);
  }

  getInvoices(partnerId?: string, month?: string): Promise<B2bInvoice[]> {
    const params: Record<string, string> = {};
    if (partnerId) params.partnerId = partnerId;
    if (month) params.month = month;
    return springHttp.get<B2bInvoice[]>('/b2b-invoices', Object.keys(params).length ? params : undefined);
  }

  getInvoice(id: string): Promise<B2bInvoice> {
    return springHttp.get<B2bInvoice>(`/b2b-invoices/${id}`);
  }

  getMarginCandidates(month: string): Promise<B2bPartnerMarginCandidates[]> {
    return springHttp.get<B2bPartnerMarginCandidates[]>('/b2b-invoices/margin-candidates', { month });
  }

  async setB2bMargins(items: B2bMarginUpdateItem[]): Promise<void> {
    await springHttp.patch('/interventions/b2b-margins', { items });
  }

  generateMonthlyInvoices(month: string): Promise<B2bMonthlyGenerationResult> {
    return springHttp.post<B2bMonthlyGenerationResult>(
      `/b2b-invoices/generate?month=${encodeURIComponent(month)}`,
    );
  }

  previewInvoicePdf(partnerId: string, month: string): Promise<{ pdfBase64: string; filename: string }> {
    return springHttp.get<{ pdfBase64: string; filename: string }>('/b2b-invoices/preview-pdf', { partnerId, month });
  }

  getInvoicePdf(invoiceId: string): Promise<{ pdfBase64: string; filename: string }> {
    return springHttp.get<{ pdfBase64: string; filename: string }>(`/b2b-invoices/${invoiceId}/pdf`);
  }

  regenerateInvoicePdf(invoiceId: string): Promise<{ pdfBase64: string; filename: string }> {
    return springHttp.post<{ pdfBase64: string; filename: string }>(`/b2b-invoices/${invoiceId}/regenerate`);
  }

  sendInvoice(id: string): Promise<B2bInvoice> {
    return springHttp.post<B2bInvoice>(`/b2b-invoices/${id}/send`);
  }

  sendInvoices(month: string): Promise<{ sent: number }> {
    return springHttp.post<{ sent: number }>(`/b2b-invoices/send-all?month=${encodeURIComponent(month)}`);
  }

  markInvoicePaid(id: string): Promise<B2bInvoice> {
    return springHttp.post<B2bInvoice>(`/b2b-invoices/${id}/paid`);
  }

  cancelInvoice(id: string): Promise<B2bInvoice> {
    return springHttp.post<B2bInvoice>(`/b2b-invoices/${id}/cancel`);
  }

  // ── Portail partenaire (le backend résout le partenaire depuis le JWT) ────

  async getMyPartner(): Promise<B2bPartner | null> {
    try {
      return await springHttp.get<B2bPartner>('/b2b/me/partner');
    } catch {
      return null;
    }
  }

  getMyInterventions(_userId: string, filters?: B2bPortalFilters): Promise<B2bPortalIntervention[]> {
    const params: Record<string, string> = {};
    if (filters?.status) params.status = filters.status;
    if (filters?.search) params.search = filters.search;
    if (filters?.from) params.from = filters.from;
    if (filters?.to) params.to = filters.to;
    return springHttp.get<B2bPortalIntervention[]>(
      '/b2b/me/interventions',
      Object.keys(params).length ? params : undefined,
    );
  }

  getMyInvoices(_userId: string): Promise<B2bInvoice[]> {
    return springHttp.get<B2bInvoice[]>('/b2b/me/invoices');
  }

  createMyIntervention(_userId: string, input: B2bInterventionInput): Promise<B2bPortalIntervention> {
    return springHttp.post<B2bPortalIntervention>('/b2b/me/interventions', input);
  }

  createAccess(partner: B2bPartner, createdBy?: string): Promise<B2bAccessCredentials> {
    return springHttp.post<B2bAccessCredentials>(`/b2b-partners/${partner.id}/access`, { createdBy });
  }

  resendAccess(partner: B2bPartner): Promise<{ email: string }> {
    return springHttp.post<{ email: string }>(`/b2b-partners/${partner.id}/resend-access`, {});
  }

  getMyDashboard(): Promise<B2bDashboardData> {
    return springHttp.get<B2bDashboardData>('/b2b/me/dashboard');
  }

  getMyInterventionDetail(interventionId: string): Promise<B2bInterventionDetail> {
    return springHttp.get<B2bInterventionDetail>(`/b2b/me/interventions/${interventionId}`);
  }

  updateMyInterventionNote(interventionId: string, note: string): Promise<B2bInterventionDetail> {
    return springHttp.patch<B2bInterventionDetail>(`/b2b/me/interventions/${interventionId}/note`, { note });
  }

  getMySites(_userId: string): Promise<B2bSite[]> {
    return springHttp.get<B2bSite[]>('/b2b/me/sites');
  }

  getSitesByPartner(partnerId: string): Promise<B2bSite[]> {
    return springHttp.get<B2bSite[]>(`/b2b-partners/${partnerId}/sites`);
  }

  createMySite(_userId: string, input: B2bSiteInput): Promise<B2bSite> {
    return springHttp.post<B2bSite>('/b2b/me/sites', input);
  }

  updateMySite(_userId: string, id: string, input: B2bSiteInput): Promise<B2bSite> {
    return springHttp.put<B2bSite>(`/b2b/me/sites/${id}`, input);
  }

  async deleteMySite(_userId: string, id: string): Promise<void> {
    await springHttp.delete(`/b2b/me/sites/${id}`);
  }

  createInvoicePaymentIntent(invoiceId: string): Promise<B2bInvoicePaymentIntent> {
    return springHttp.post<B2bInvoicePaymentIntent>(`/b2b/me/invoices/${invoiceId}/payment-intent`, {});
  }

  confirmInvoicePayment(invoiceId: string, paymentIntentId: string): Promise<{ paid: boolean; paidAt?: string }> {
    return springHttp.post(`/b2b/me/invoices/${invoiceId}/confirm-payment`, { paymentIntentId });
  }

  getMySecuritySettings(): Promise<B2bSecuritySettings> {
    return springHttp.get<B2bSecuritySettings>('/b2b/me/security');
  }

  toggleResetEmail(enabled: boolean): Promise<B2bSecuritySettings> {
    return springHttp.patch<B2bSecuritySettings>('/b2b/me/security/reset-email-preference', { enabled });
  }

  requestEmailChange(newEmail: string): Promise<{ sent: boolean; expiresAt: string }> {
    return springHttp.post('/b2b/me/security/email-change', { newEmail });
  }

  confirmEmailChange(code: string): Promise<{ contactEmail: string }> {
    return springHttp.post('/b2b/me/security/email-change/confirm', { code });
  }

  getNotificationRecipients(): Promise<B2bNotificationRecipient[]> {
    return springHttp.get<B2bNotificationRecipient[]>('/b2b-notification-recipients');
  }

  addNotificationRecipient(action: B2bNotificationAction, email: string): Promise<B2bNotificationRecipient> {
    return springHttp.post<B2bNotificationRecipient>('/b2b-notification-recipients', { action, email });
  }

  updateNotificationRecipient(id: string, email: string): Promise<B2bNotificationRecipient> {
    return springHttp.put<B2bNotificationRecipient>(`/b2b-notification-recipients/${id}`, { email });
  }

  async deleteNotificationRecipient(id: string): Promise<void> {
    await springHttp.delete(`/b2b-notification-recipients/${id}`);
  }

  createMyTestIntervention(
    _userId: string,
    input: B2bInterventionInput,
  ): Promise<{ id: string; reference: string; createdAt: string }> {
    return springHttp.post('/b2b/me/test-interventions', input);
  }

  getMyTestInterventions(_userId: string): Promise<B2bTestIntervention[]> {
    return springHttp.get<B2bTestIntervention[]>('/b2b/me/test-interventions');
  }

  getMyTestIntervention(_userId: string, id: string): Promise<B2bTestIntervention> {
    return springHttp.get<B2bTestIntervention>(`/b2b/me/test-interventions/${id}`);
  }

  getTestInterventions(filters?: {
    search?: string;
    partnerId?: string;
    category?: string;
  }): Promise<B2bTestIntervention[]> {
    const params: Record<string, string> = {};
    if (filters?.search) params.search = filters.search;
    if (filters?.partnerId) params.partnerId = filters.partnerId;
    if (filters?.category) params.category = filters.category;
    return springHttp.get<B2bTestIntervention[]>(
      '/b2b/test-interventions',
      Object.keys(params).length ? params : undefined,
    );
  }

  async deleteTestIntervention(id: string): Promise<void> {
    await springHttp.delete(`/b2b/test-interventions/${id}`);
  }

  getQualificationRequests(): Promise<B2bQualificationRequest[]> {
    return springHttp.get<B2bQualificationRequest[]>('/b2b-qualification-requests');
  }

  approveQualificationRequest(
    id: string,
    partner: import('@/services/interfaces/b2b.interface').B2bPartnerInput,
  ): Promise<B2bAccessCredentials & { partnerId: string }> {
    return springHttp.post<B2bAccessCredentials & { partnerId: string }>(
      `/b2b-qualification-requests/${id}/approve`,
      partner,
    );
  }

  async rejectQualificationRequest(id: string, reason: string): Promise<void> {
    await springHttp.post(`/b2b-qualification-requests/${id}/reject`, { reason });
  }

  resendQualificationRequestEmail(id: string): Promise<{ sent: boolean; resendAvailableAt: string }> {
    return springHttp.post<{ sent: boolean; resendAvailableAt: string }>(
      `/b2b-qualification-requests/${id}/resend-email`,
      {},
    );
  }
}

export const springB2bService = new SpringB2bService();
