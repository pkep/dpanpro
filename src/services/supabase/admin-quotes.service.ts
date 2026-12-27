import { supabase } from '@/integrations/supabase/client';
import { toExplicitEdgeError } from '@/lib/edgeFunctionError';
import type {
  IAdminQuotesService, AdminQuote, AdminQuoteInput, AdminQuoteLine, AdminQuoteLineInput,
  AdminQuoteFilters, AdminQuotePromoteInput, AdminQuoteStatus, AdminQuoteBillingType,
} from '@/services/interfaces/admin-quotes.interface';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

function num(value: unknown): number {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
}

function mapLine(row: Record<string, unknown>): AdminQuoteLine {
  return {
    id: String(row.id),
    lineType: (row.line_type as AdminQuoteLine['lineType']) ?? 'service',
    label: String(row.label ?? ''),
    description: (row.description as string) ?? null,
    basePrice: num(row.base_price),
    multiplier: num(row.multiplier) || 1,
    calculatedPrice: num(row.calculated_price),
    displayOrder: Number(row.display_order ?? 0),
  };
}

function mapQuote(row: Record<string, unknown>, lines: AdminQuoteLine[]): AdminQuote {
  return {
    id: String(row.id),
    reference: String(row.reference ?? ''),
    status: (row.status as AdminQuoteStatus) ?? 'draft',
    clientId: (row.client_id as string) ?? null,
    billingType: (row.billing_type as AdminQuoteBillingType) ?? 'client',
    b2bPartnerId: (row.b2b_partner_id as string) ?? null,
    clientFirstName: (row.client_first_name as string) ?? null,
    clientLastName: (row.client_last_name as string) ?? null,
    clientEmail: (row.client_email as string) ?? null,
    clientPhone: (row.client_phone as string) ?? null,
    companyName: (row.company_name as string) ?? null,
    siret: (row.siret as string) ?? null,
    vatNumber: (row.vat_number as string) ?? null,
    address: (row.address as string) ?? null,
    postalCode: (row.postal_code as string) ?? null,
    city: (row.city as string) ?? null,
    latitude: row.latitude != null ? Number(row.latitude) : null,
    longitude: row.longitude != null ? Number(row.longitude) : null,
    category: (row.category as AdminQuote['category']) ?? 'other',
    title: String(row.title ?? ''),
    description: (row.description as string) ?? null,
    priority: (row.priority as AdminQuote['priority']) ?? 'normal',
    technicianId: (row.technician_id as string) ?? null,
    currency: String(row.currency ?? 'eur'),
    vatRate: num(row.vat_rate),
    totalHt: num(row.total_ht),
    vatAmount: num(row.vat_amount),
    totalTtc: num(row.total_ttc),
    validUntil: (row.valid_until as string) ?? null,
    clientNotes: (row.client_notes as string) ?? null,
    notes: (row.notes as string) ?? null,
    paymentTerms: (row.payment_terms as string) ?? null,
    questionnaireAnswers: Array.isArray(row.questionnaire_answers) ? row.questionnaire_answers as string[] : [],
    extraEmails: Array.isArray(row.extra_emails) ? (row.extra_emails as unknown[]).filter((e): e is string => typeof e === 'string') : [],
    sentAt: (row.sent_at as string) ?? null,
    promotedAt: (row.promoted_at as string) ?? null,
    promotedInterventionId: (row.promoted_intervention_id as string) ?? null,
    createdAt: String(row.created_at ?? ''),
    updatedAt: (row.updated_at as string) ?? null,
    lines,
  };
}

async function resolveClient(input: AdminQuoteInput): Promise<{
  clientId: string | null;
  billingType: AdminQuoteBillingType;
  b2bPartnerId: string | null;
}> {
  let clientId = input.clientId ?? null;
  let billingType: AdminQuoteBillingType = input.billingType ?? 'client';
  let b2bPartnerId = input.b2bPartnerId ?? null;
  const email = input.clientEmail?.trim().toLowerCase();
  const phone = input.clientPhone?.trim();

  if (!clientId && (email || phone)) {
    let user: { id: string; role?: string } | null = null;
    if (email) {
      const { data } = await db.from('users').select('id, role').eq('email', email).maybeSingle();
      user = data ?? null;
    }
    if (!user && phone) {
      const { data } = await db.from('users').select('id, role').eq('phone', phone).maybeSingle();
      user = data ?? null;
    }
    if (user) {
      clientId = String(user.id);
      if (user.role === 'b2b') {
        billingType = 'b2b';
        const { data: partner } = await db.from('b2b_partners').select('id').eq('user_id', user.id).maybeSingle();
        if (partner?.id) b2bPartnerId = String(partner.id);
      }
    }
  }

  if (billingType === 'b2b' && !b2bPartnerId) {
    let partner: { id: string } | null = null;
    if (email) {
      const { data } = await db.from('b2b_partners').select('id').ilike('contact_email', email).maybeSingle();
      partner = data ?? null;
    }
    if (!partner && phone) {
      const { data } = await db.from('b2b_partners').select('id').eq('contact_phone', phone).maybeSingle();
      partner = data ?? null;
    }
    if (partner?.id) b2bPartnerId = String(partner.id);
  }
  return { clientId, billingType, b2bPartnerId };
}

const MAX_EXTRA_EMAILS = 3;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeExtraEmails(raw: unknown, clientEmail?: string | null): string[] {
  if (!Array.isArray(raw)) return [];
  const client = (clientEmail ?? '').trim().toLowerCase();
  const result: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const email = item.trim().toLowerCase();
    if (!email || email === client) continue;
    if (!EMAIL_PATTERN.test(email)) throw new Error(`Adresse email supplémentaire invalide : ${item.trim()}`);
    if (!result.includes(email)) result.push(email);
  }
  if (result.length > MAX_EXTRA_EMAILS) {
    throw new Error(`Maximum ${MAX_EXTRA_EMAILS} destinataires supplémentaires`);
  }
  return result;
}

async function resolveVatRate(input: AdminQuoteInput, billingType: AdminQuoteBillingType, b2bPartnerId: string | null): Promise<number> {
  if (billingType === 'b2b') {
    if (input.vatRate != null) {
      const requested = Number(input.vatRate);
      if (requested !== 0 && requested !== 20) {
        throw new Error('Taux de TVA B2B invalide (0 ou 20 uniquement)');
      }
      return requested;
    }
    if (!b2bPartnerId) return 20;
    const { data: partner } = await db
      .from('b2b_partners').select('construction_company').eq('id', b2bPartnerId).maybeSingle();
    return partner?.construction_company === true ? 0 : 20;
  }
  const isCompany = Boolean(input.companyName?.trim());
  const { data: svc } = await db
    .from('services')
    .select('vat_rate_individual, vat_rate_professional')
    .eq('code', input.category)
    .maybeSingle();
  const configured = isCompany ? svc?.vat_rate_professional : svc?.vat_rate_individual;
  if (configured != null && Number.isFinite(Number(configured))) return Number(configured);
  return isCompany ? 20 : 10;
}

function computeTotals(lines: AdminQuoteLineInput[], vatRate: number) {
  const computed = lines.map((line) => ({
    ...line,
    calculatedPrice: Math.round(Number(line.basePrice || 0) * Number(line.multiplier || 1) * 100) / 100,
  }));
  const totalHt = Math.round(computed.reduce((sum, l) => sum + l.calculatedPrice, 0) * 100) / 100;
  const vatAmount = Math.round(totalHt * (vatRate / 100) * 100) / 100;
  const totalTtc = Math.round((totalHt + vatAmount) * 100) / 100;
  return { computed, totalHt, vatAmount, totalTtc };
}

async function insertLines(quoteId: string, lines: AdminQuoteLineInput[]) {
  if (lines.length === 0) return;
  const payload = lines.map((line, index) => ({
    quote_id: quoteId,
    line_type: line.lineType || 'service',
    label: line.label.trim(),
    description: line.description?.trim() || null,
    base_price: Number(line.basePrice || 0),
    multiplier: Number(line.multiplier || 1),
    calculated_price: Math.round(Number(line.basePrice || 0) * Number(line.multiplier || 1) * 100) / 100,
    display_order: index,
  }));
  const { error } = await db.from('quote_lines').insert(payload);
  if (error) throw error;
}

function generateReference(): string {
  const year = new Date().getFullYear();
  return `DEV-${year}-${crypto.randomUUID().replace(/-/g, '').slice(0, 4).toUpperCase()}`;
}

class SupabaseAdminQuotesService implements IAdminQuotesService {
  private async loadLines(quoteIds: string[]): Promise<Map<string, AdminQuoteLine[]>> {
    const map = new Map<string, AdminQuoteLine[]>();
    if (quoteIds.length === 0) return map;
    const { data, error } = await db
      .from('quote_lines')
      .select('*')
      .in('quote_id', quoteIds)
      .order('display_order', { ascending: true });
    if (error) throw error;
    for (const row of (data || []) as Record<string, unknown>[]) {
      const key = String(row.quote_id);
      map.set(key, [...(map.get(key) ?? []), mapLine(row)]);
    }
    return map;
  }

  async listQuotes(filters?: AdminQuoteFilters): Promise<AdminQuote[]> {
    let query = db.from('quotes').select('*').order('created_at', { ascending: false });
    if (filters?.status && filters.status !== 'all') query = query.eq('status', filters.status);
    if (filters?.from) query = query.gte('created_at', `${filters.from}T00:00:00`);
    if (filters?.to) query = query.lte('created_at', `${filters.to}T23:59:59`);
    if (filters?.technicianId) query = query.eq('technician_id', filters.technicianId);
    const { data, error } = await query;
    if (error) throw error;
    const rows = (data || []) as Record<string, unknown>[];
    const linesMap = await this.loadLines(rows.map((r) => String(r.id)));
    const q = (filters?.search || '').trim().toLowerCase();
    return rows
      .map((r) => mapQuote(r, linesMap.get(String(r.id)) ?? []))
      .filter((quote) => !q
        || quote.reference.toLowerCase().includes(q)
        || (quote.clientFirstName || '').toLowerCase().includes(q)
        || (quote.clientLastName || '').toLowerCase().includes(q)
        || (quote.clientEmail || '').toLowerCase().includes(q)
        || (quote.clientPhone || '').toLowerCase().includes(q)
        || (quote.companyName || '').toLowerCase().includes(q)
        || (quote.address || '').toLowerCase().includes(q)
        || (quote.city || '').toLowerCase().includes(q)
        || quote.title.toLowerCase().includes(q)
        || quote.extraEmails.some((email) => email.toLowerCase().includes(q)));
  }

  async getQuote(id: string): Promise<AdminQuote> {
    const { data, error } = await db.from('quotes').select('*').eq('id', id).single();
    if (error) throw error;
    const { data: lines, error: linesError } = await db
      .from('quote_lines').select('*').eq('quote_id', id).order('display_order', { ascending: true });
    if (linesError) throw linesError;
    return mapQuote(data as Record<string, unknown>, ((lines || []) as Record<string, unknown>[]).map(mapLine));
  }

  async createQuote(input: AdminQuoteInput): Promise<AdminQuote> {
    const resolved = await resolveClient(input);
    const vatRate = await resolveVatRate(input, resolved.billingType, resolved.b2bPartnerId);
    const extraEmails = normalizeExtraEmails(input.extraEmails, input.clientEmail);
    const totals = computeTotals(input.lines, vatRate);
    let quoteId: string | null = null;
    for (let attempt = 0; attempt < 5 && !quoteId; attempt++) {
      const { data, error } = await db
        .from('quotes')
        .insert({
          reference: generateReference(),
          status: 'draft',
          client_id: resolved.clientId,
          billing_type: resolved.billingType,
          b2b_partner_id: resolved.b2bPartnerId,
          client_first_name: input.clientFirstName?.trim() || null,
          client_last_name: input.clientLastName?.trim() || null,
          client_email: input.clientEmail?.trim().toLowerCase() || null,
          client_phone: input.clientPhone?.trim() || null,
          company_name: input.companyName?.trim() || null,
          siret: input.siret?.trim() || null,
          vat_number: input.vatNumber?.trim() || null,
          address: input.address?.trim() || null,
          postal_code: input.postalCode?.trim() || null,
          city: input.city?.trim() || null,
          latitude: input.latitude ?? null,
          longitude: input.longitude ?? null,
          category: input.category,
          title: input.title.trim(),
          description: input.description?.trim() || null,
          priority: input.priority || 'normal',
          technician_id: input.technicianId || null,
          currency: 'eur',
          vat_rate: vatRate,
          total_ht: totals.totalHt,
          vat_amount: totals.vatAmount,
          total_ttc: totals.totalTtc,
          valid_until: input.validUntil || new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
          client_notes: input.clientNotes?.trim() || null,
          notes: input.notes?.trim() || null,
          payment_terms: input.paymentTerms?.trim() || null,
          questionnaire_answers: input.questionnaireAnswers && input.questionnaireAnswers.length ? input.questionnaireAnswers : null,
          extra_emails: extraEmails,
        })
        .select('id')
        .single();
      if (error) {
        if ((error as { code?: string }).code === '23505' && attempt < 4) continue;
        throw error;
      }
      quoteId = String((data as { id: string }).id);
    }
    if (!quoteId) throw new Error('Impossible de générer la référence du devis');
    await insertLines(quoteId, input.lines);
    return this.getQuote(quoteId);
  }

  async updateQuote(id: string, input: AdminQuoteInput): Promise<AdminQuote> {
    const existing = await this.getQuote(id);
    if (existing.status === 'promoted' || existing.status === 'cancelled') {
      throw new Error('Un devis promu ou annulé ne peut plus être modifié');
    }
    const resolved = await resolveClient(input);
    const vatRate = await resolveVatRate(input, resolved.billingType, resolved.b2bPartnerId);
    const extraEmails = normalizeExtraEmails(input.extraEmails, input.clientEmail);
    if (existing.status === 'sent') {
      const same = existing.extraEmails.length === extraEmails.length
        && existing.extraEmails.every((email, index) => email === extraEmails[index]);
      if (!same) throw new Error('Les destinataires supplémentaires ne sont plus modifiables après envoi');
    }
    const totals = computeTotals(input.lines, vatRate);
    const { error } = await db.from('quotes').update({
      client_id: resolved.clientId,
      billing_type: resolved.billingType,
      b2b_partner_id: resolved.b2bPartnerId,
      client_first_name: input.clientFirstName?.trim() || null,
      client_last_name: input.clientLastName?.trim() || null,
      client_email: input.clientEmail?.trim().toLowerCase() || null,
      client_phone: input.clientPhone?.trim() || null,
      company_name: input.companyName?.trim() || null,
      siret: input.siret?.trim() || null,
      vat_number: input.vatNumber?.trim() || null,
      address: input.address?.trim() || null,
      postal_code: input.postalCode?.trim() || null,
      city: input.city?.trim() || null,
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      category: input.category,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      priority: input.priority || 'normal',
      technician_id: input.technicianId || null,
      vat_rate: vatRate,
      total_ht: totals.totalHt,
      vat_amount: totals.vatAmount,
      total_ttc: totals.totalTtc,
      valid_until: input.validUntil || existing.validUntil,
      client_notes: input.clientNotes?.trim() || null,
      notes: input.notes?.trim() || null,
      payment_terms: input.paymentTerms?.trim() || null,
      questionnaire_answers: input.questionnaireAnswers && input.questionnaireAnswers.length ? input.questionnaireAnswers : null,
      extra_emails: extraEmails,
      updated_at: new Date().toISOString(),
    }).eq('id', id);
    if (error) throw error;
    const { error: deleteError } = await db.from('quote_lines').delete().eq('quote_id', id);
    if (deleteError) throw deleteError;
    await insertLines(id, input.lines);
    return this.getQuote(id);
  }

  async deleteQuote(id: string): Promise<void> {
    const quote = await this.getQuote(id);
    if (quote.status !== 'draft') throw new Error('Seuls les devis en brouillon peuvent être supprimés');
    const { error } = await db.from('quotes').delete().eq('id', id);
    if (error) throw error;
  }

  async cancelQuote(id: string): Promise<AdminQuote> {
    const quote = await this.getQuote(id);
    if (quote.status === 'promoted') throw new Error('Un devis promu ne peut pas être annulé');
    const { error } = await db.from('quotes').update({ status: 'cancelled', updated_at: new Date().toISOString() }).eq('id', id);
    if (error) throw error;
    return this.getQuote(id);
  }

  async getQuotePdf(id: string): Promise<{ pdfBase64: string; filename: string }> {
    const { data, error } = await supabase.functions.invoke('admin-quote-pdf', {
      body: { quoteId: id },
    });
    if (error) throw await toExplicitEdgeError(error);
    if (data?.error) throw new Error(data.error);
    return data as { pdfBase64: string; filename: string };
  }

  async sendQuote(id: string): Promise<AdminQuote> {
    const { data, error } = await supabase.functions.invoke('send-admin-quote', {
      body: { quoteId: id },
    });
    if (error) throw await toExplicitEdgeError(error);
    if (data?.error) throw new Error(data.error);
    return this.getQuote(id);
  }

  async promoteQuote(id: string, input: AdminQuotePromoteInput): Promise<{ interventionId: string; trackingCode?: string; status?: string }> {
    const { data, error } = await supabase.functions.invoke('promote-admin-quote', {
      body: { quoteId: id, ...input },
    });
    if (error) throw await toExplicitEdgeError(error);
    if (data?.error) throw new Error(data.error);
    return data as { interventionId: string; trackingCode?: string; status?: string };
  }
}

export const adminQuotesService = new SupabaseAdminQuotesService();
