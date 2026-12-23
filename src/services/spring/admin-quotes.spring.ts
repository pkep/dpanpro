import { springHttp } from './http-client';
import type {
  IAdminQuotesService, AdminQuote, AdminQuoteInput, AdminQuoteFilters, AdminQuotePromoteInput,
} from '@/services/interfaces/admin-quotes.interface';

export class SpringAdminQuotesService implements IAdminQuotesService {
  listQuotes(filters?: AdminQuoteFilters): Promise<AdminQuote[]> {
    const params: Record<string, string> = {};
    if (filters?.search) params.search = filters.search;
    if (filters?.status && filters.status !== 'all') params.status = filters.status;
    if (filters?.from) params.from = filters.from;
    if (filters?.to) params.to = filters.to;
    if (filters?.technicianId) params.technicianId = filters.technicianId;
    return springHttp.get<AdminQuote[]>('/admin/quotes', Object.keys(params).length ? params : undefined);
  }

  getQuote(id: string): Promise<AdminQuote> {
    return springHttp.get<AdminQuote>(`/admin/quotes/${id}`);
  }

  createQuote(input: AdminQuoteInput): Promise<AdminQuote> {
    return springHttp.post<AdminQuote>('/admin/quotes', input);
  }

  updateQuote(id: string, input: AdminQuoteInput): Promise<AdminQuote> {
    return springHttp.put<AdminQuote>(`/admin/quotes/${id}`, input);
  }

  async deleteQuote(id: string): Promise<void> {
    await springHttp.delete(`/admin/quotes/${id}`);
  }

  cancelQuote(id: string): Promise<AdminQuote> {
    return springHttp.post<AdminQuote>(`/admin/quotes/${id}/cancel`, {});
  }

  getQuotePdf(id: string): Promise<{ pdfBase64: string; filename: string }> {
    return springHttp.get<{ pdfBase64: string; filename: string }>(`/admin/quotes/${id}/pdf`);
  }

  sendQuote(id: string): Promise<AdminQuote> {
    return springHttp.post<AdminQuote>(`/admin/quotes/${id}/send`, {});
  }

  promoteQuote(id: string, input: AdminQuotePromoteInput): Promise<{ interventionId: string; trackingCode?: string; status?: string }> {
    return springHttp.post(`/admin/quotes/${id}/promote`, input);
  }
}

export const springAdminQuotesService = new SpringAdminQuotesService();
