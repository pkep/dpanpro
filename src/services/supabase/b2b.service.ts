import { supabase } from '@/integrations/supabase/client';
import type {
  IB2bService, B2bPartner, B2bPartnerInput,
  B2bInvoice, B2bInvoiceLine, B2bPortalIntervention, B2bPortalFilters,
  B2bInterventionInput, B2bAccessCredentials, B2bMonthlyGenerationResult,
  B2bSite, B2bSiteInput, B2bDashboardData, B2bInterventionDetail,
  B2bSecuritySettings, B2bInvoicePaymentIntent, B2bNotificationRecipient,
  B2bNotificationAction, B2bQualificationRequest, B2bActivityType, B2bManagedSitesCount,
  B2bTestIntervention, B2bPartnerMarginCandidates, B2bMarginCandidate, B2bMarginUpdateItem,
} from '@/services/interfaces/b2b.interface';
import { geocodingService } from '@/services/components/geocoding/geocoding.service';
import { recordInterventionStatusChange } from '@/services/supabase/intervention-history-status.service';
import { toExplicitEdgeError } from '@/lib/edgeFunctionError';

// Tables absentes des types Supabase générés tant que la migration V39 n'est pas régénérée.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

async function edgeInvoke(name: string, options?: { body?: Record<string, unknown>; method?: string }) {
  const { data, error } = await supabase.functions.invoke(name, options as never);
  if (error) throw await toExplicitEdgeError(error);
  if (data && typeof data === 'object' && 'error' in data && (data as { error?: string }).error) {
    throw new Error((data as { error: string }).error);
  }
  return data;
}

const mapPartner = (r: Record<string, unknown>): B2bPartner => ({
  id: String(r.id),
  companyName: (r.company_name as string) ?? '',
  siret: (r.siret as string) ?? null,
  vatNumber: (r.vat_number as string) ?? null,
  address: (r.address as string) ?? null,
  postalCode: (r.postal_code as string) ?? null,
  city: (r.city as string) ?? null,
  contactLastname: (r.contact_lastname as string) ?? null,
  contactFirstname: (r.contact_firstname as string) ?? null,
  contactPhone: (r.contact_phone as string) ?? null,
  contactEmail: (r.contact_email as string) ?? null,
  userId: (r.user_id as string) ?? null,
  userActive: typeof r.user_active === 'boolean' ? r.user_active : null,
  userMustChangePassword: typeof r.user_must_change_password === 'boolean' ? r.user_must_change_password : null,
  isActive: r.is_active !== false,
  constructionCompany: r.construction_company === true,
  isTestAccount: r.is_test_account === true,
  createdAt: (r.created_at as string) ?? undefined,
  updatedAt: (r.updated_at as string) ?? undefined,
});

const mapLine = (r: Record<string, unknown>): B2bInvoiceLine => ({
  id: String(r.id),
  interventionId: (r.intervention_id as string) ?? null,
  label: (r.label as string) ?? null,
  amount: Number(r.amount ?? 0),
  details: (r.details as B2bInvoiceLine['details']) ?? undefined,
});

const computeDueDate = (periodStart: string | null, periodEnd: string | null): string | null => {
  const base = periodEnd || periodStart;
  if (!base) return null;
  const d = new Date(`${base}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 3)).toISOString().slice(0, 10);
};

const mapInvoice = (r: Record<string, unknown>, lines: B2bInvoiceLine[]): B2bInvoice => {
  const status = (r.status as B2bInvoice['status']) ?? 'draft';
  const periodStart = (r.period_start as string) ?? null;
  const periodEnd = (r.period_end as string) ?? null;
  const types = [...new Set(
    lines.map((l) => l.details?.category).filter((c): c is string => Boolean(c)),
  )];
  return {
    id: String(r.id),
    partnerId: String(r.partner_id),
    partnerName: (r.partner_name as string) ?? null,
    number: (r.number as string) ?? null,
    periodStart,
    periodEnd,
    status,
    totalHt: Number(r.total_ht ?? 0),
    vatAmount: Number(r.vat_amount ?? 0),
    totalTtc: Number(r.total_ttc ?? 0),
    pdfUrl: (r.pdf_url as string) ?? null,
    sentAt: (r.sent_at as string) ?? null,
    paidAt: (r.paid_at as string) ?? null,
    createdAt: (r.created_at as string) ?? undefined,
    dueDate: computeDueDate(periodStart, periodEnd),
    interventionTypes: types,
    isPayable: status === 'sent',
    lines,
  };
};

const mapSite = (r: Record<string, unknown>, count?: number): B2bSite => ({
  id: String(r.id),
  partnerId: String(r.partner_id),
  name: String(r.name ?? ''),
  type: (r.type as B2bSite['type']) ?? 'building',
  details: (r.details as string) ?? null,
  address: String(r.address ?? ''),
  postalCode: (r.postal_code as string) ?? null,
  city: (r.city as string) ?? null,
  managerName: String(r.manager_name ?? ''),
  conciergeName: (r.concierge_name as string) ?? null,
  conciergePhone: (r.concierge_phone as string) ?? null,
  isActive: r.is_active !== false,
  interventionsCount12m: count,
  createdAt: (r.created_at as string) ?? undefined,
  updatedAt: (r.updated_at as string) ?? undefined,
});

const mapTestIntervention = (r: Record<string, unknown>): B2bTestIntervention => {
  const partner = r.b2b_partners as { company_name?: string } | null;
  return {
    id: String(r.id),
    reference: String(r.reference ?? ''),
    partnerId: String(r.partner_id),
    partnerName: partner?.company_name ?? null,
    createdBy: (r.created_by as string) ?? null,
    category: String(r.category ?? ''),
    title: String(r.title ?? ''),
    description: (r.description as string) ?? null,
    address: String(r.address ?? ''),
    postalCode: String(r.postal_code ?? ''),
    city: String(r.city ?? ''),
    clientFirstName: String(r.client_first_name ?? ''),
    clientLastName: String(r.client_last_name ?? ''),
    clientPhone: String(r.client_phone ?? ''),
    clientEmail: (r.client_email as string) ?? null,
    b2bOrderReference: (r.b2b_order_reference as string) ?? null,
    b2bSiteId: (r.b2b_site_id as string) ?? null,
    b2bSiteName: (r.b2b_site_name as string) ?? null,
    priority: (r.priority as string) ?? null,
    scheduledAt: (r.scheduled_at as string) ?? null,
    photos: Array.isArray(r.photos) ? (r.photos as unknown[]).map(String) : [],
    questionnaireAnswers: Array.isArray(r.questionnaire_answers)
      ? (r.questionnaire_answers as unknown[]).map(String)
      : [],
    prixMin: r.prix_min != null ? Number(r.prix_min) : null,
    prixMax: r.prix_max != null ? Number(r.prix_max) : null,
    payload: (r.payload as Record<string, unknown>) ?? {},
    createdAt: String(r.created_at ?? ''),
  };
};

async function enrichInvoiceLines(lines: B2bInvoiceLine[]): Promise<B2bInvoiceLine[]> {
  const ids = [...new Set(lines.map((l) => l.interventionId).filter((v): v is string => Boolean(v)))];
  if (ids.length === 0) return lines;
  const { data: interventions } = await db
    .from('interventions')
    .select('id, category, status, b2b_site_id')
    .in('id', ids);
  const rows = (interventions || []) as Array<Record<string, unknown>>;
  const siteIds = [...new Set(rows.map((r) => r.b2b_site_id).filter(Boolean).map(String))];
  const siteNames = new Map<string, string>();
  if (siteIds.length > 0) {
    const { data: sites } = await db.from('b2b_sites').select('id, name').in('id', siteIds);
    for (const site of (sites || []) as Array<Record<string, unknown>>) {
      siteNames.set(String(site.id), String(site.name ?? ''));
    }
  }
  const byId = new Map(rows.map((r) => [String(r.id), r]));
  return lines.map((line) => {
    const intervention = line.interventionId ? byId.get(line.interventionId) : null;
    if (!intervention) return line;
    return {
      ...line,
      details: {
        ...line.details,
        category: (intervention.category as string) ?? null,
        interventionStatus: (intervention.status as string) ?? null,
        siteName: intervention.b2b_site_id
          ? siteNames.get(String(intervention.b2b_site_id)) ?? null
          : null,
      },
    };
  });
}

class SupabaseB2bService implements IB2bService {
  private partnerToRow(input: B2bPartnerInput): Record<string, unknown> {
    const row: Record<string, unknown> = {};
    if (input.companyName !== undefined) row.company_name = input.companyName;
    if (input.siret !== undefined) row.siret = input.siret || null;
    if (input.vatNumber !== undefined) row.vat_number = input.vatNumber || null;
    if (input.address !== undefined) row.address = input.address || null;
    if (input.postalCode !== undefined) row.postal_code = input.postalCode || null;
    if (input.city !== undefined) row.city = input.city || null;
    if (input.contactLastname !== undefined) row.contact_lastname = input.contactLastname || null;
    if (input.contactFirstname !== undefined) row.contact_firstname = input.contactFirstname || null;
    if (input.contactPhone !== undefined) row.contact_phone = input.contactPhone || null;
    if (input.contactEmail !== undefined) row.contact_email = input.contactEmail || null;
    if (input.isActive !== undefined) row.is_active = input.isActive;
    if (input.constructionCompany !== undefined) row.construction_company = input.constructionCompany;
    if (input.isTestAccount !== undefined) row.is_test_account = input.isTestAccount;
    return row;
  }

  private async userStatusById(userIds: string[]): Promise<Map<string, { active: boolean; mustChangePassword: boolean }>> {
    const map = new Map<string, { active: boolean; mustChangePassword: boolean }>();
    if (userIds.length === 0) return map;
    const { data } = await db.from('users').select('id, is_active, must_change_password').in('id', userIds);
    for (const u of (data || []) as Array<{ id: string; is_active?: boolean; must_change_password?: boolean }>) {
      map.set(String(u.id), {
        active: u.is_active !== false,
        mustChangePassword: u.must_change_password === true,
      });
    }
    return map;
  }

  async getPartners(search?: string): Promise<B2bPartner[]> {
    const { data, error } = await db.from('b2b_partners').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    const rows = (data || []) as Record<string, unknown>[];
    const userIds = rows.map((r) => r.user_id).filter(Boolean).map(String);
    const statusMap = await this.userStatusById(userIds);
    const q = (search || '').trim().toLowerCase();
    return rows
      .map((r) => {
        const status = r.user_id ? statusMap.get(String(r.user_id)) : null;
        return mapPartner({
          ...r,
          user_active: r.user_id ? status?.active ?? false : null,
          user_must_change_password: r.user_id ? status?.mustChangePassword ?? false : null,
        });
      })
      .filter((p) => !q
        || p.companyName.toLowerCase().includes(q)
        || (p.siret || '').includes(q)
        || (p.city || '').toLowerCase().includes(q));
  }

  async getPartner(id: string): Promise<B2bPartner> {
    const { data, error } = await db.from('b2b_partners').select('*').eq('id', id).single();
    if (error) throw error;
    const userId = (data as Record<string, unknown>).user_id;
    const statusMap = await this.userStatusById(userId ? [String(userId)] : []);
    const status = userId ? statusMap.get(String(userId)) : null;
    return mapPartner({
      ...(data as Record<string, unknown>),
      user_active: userId ? status?.active ?? false : null,
      user_must_change_password: userId ? status?.mustChangePassword ?? false : null,
    });
  }

  async createPartner(input: B2bPartnerInput): Promise<B2bPartner> {
    const { data, error } = await db.from('b2b_partners').insert(this.partnerToRow(input)).select('id').single();
    if (error) throw error;
    return this.getPartner(String(data.id));
  }

  async updatePartner(id: string, input: B2bPartnerInput): Promise<B2bPartner> {
    const { error } = await db.from('b2b_partners').update(this.partnerToRow(input)).eq('id', id);
    if (error) throw error;
    return this.getPartner(id);
  }

  async deletePartner(id: string): Promise<void> {
    const { error } = await db.from('b2b_partners').delete().eq('id', id);
    if (error) throw error;
  }

  async getInvoices(partnerId?: string, month?: string): Promise<B2bInvoice[]> {
    let query = db.from('b2b_invoices').select('*, b2b_partners(company_name)').order('created_at', { ascending: false });
    if (partnerId) query = query.eq('partner_id', partnerId);
    if (month) query = query.eq('period_start', `${month}-01`);
    const { data, error } = await query;
    if (error) throw error;
    const rows = (data || []) as Record<string, unknown>[];
    const ids = rows.map((r) => r.id);
    const linesByInvoice = new Map<string, B2bInvoiceLine[]>();
    if (ids.length) {
      const { data: lines } = await db.from('b2b_invoices_lines').select('id, invoice_id, intervention_id, label, amount, vat_rate, details, created_at').in('invoice_id', ids);
      for (const l of (lines || []) as Record<string, unknown>[]) {
        const key = String(l.invoice_id);
        linesByInvoice.set(key, [...(linesByInvoice.get(key) || []), mapLine(l)]);
      }
    }
    const enrichedByInvoice = new Map<string, B2bInvoiceLine[]>();
    for (const [id, lineList] of linesByInvoice) {
      enrichedByInvoice.set(id, await enrichInvoiceLines(lineList));
    }
    return rows.map((r) => {
      const partner = r.b2b_partners as { company_name?: string } | null;
      return mapInvoice({ ...r, partner_name: partner?.company_name ?? null }, enrichedByInvoice.get(String(r.id)) || []);
    });
  }

  async getInvoice(id: string): Promise<B2bInvoice> {
    const { data, error } = await db.from('b2b_invoices').select('*, b2b_partners(company_name)').eq('id', id).single();
    if (error) throw error;
    const { data: lines } = await db.from('b2b_invoices_lines').select('id, invoice_id, intervention_id, label, amount, vat_rate, details, created_at').eq('invoice_id', id);
    const partner = data.b2b_partners as { company_name?: string } | null;
    const mappedLines = ((lines || []) as Record<string, unknown>[]).map(mapLine);
    return mapInvoice({ ...data, partner_name: partner?.company_name ?? null }, await enrichInvoiceLines(mappedLines));
  }

  async getMarginCandidates(month: string): Promise<B2bPartnerMarginCandidates[]> {
    const [yearStr, monthStr] = month.split('-');
    const year = Number(yearStr);
    const m = Number(monthStr);
    const start = `${month}-01`;
    const end = new Date(Date.UTC(year, m, 0)).toISOString().slice(0, 10);
    const from = `${start}T00:00:00.000Z`;
    const to = `${end}T23:59:59.999Z`;

    const { data: partners, error: pErr } = await db
      .from('b2b_partners')
      .select('id, company_name, construction_company, is_test_account')
      .eq('is_active', true);
    if (pErr) throw pErr;
    const activePartners = ((partners ?? []) as Array<Record<string, unknown>>)
      .filter((p) => p.is_test_account !== true)
      .map((p) => ({
        id: String(p.id),
        name: String(p.company_name ?? ''),
        construction: p.construction_company === true,
      }));
    if (activePartners.length === 0) return [];
    const partnerById = new Map(activePartners.map((p) => [p.id, p]));

    const { data: rows, error: iErr } = await db
      .from('interventions')
      .select('id, b2b_partner_id, tracking_code, b2b_order_reference, category, completed_at, final_price, estimated_price, vat_rate, b2b_margin_ht, b2b_margin_defined')
      .in('b2b_partner_id', activePartners.map((p) => p.id))
      .is('b2b_invoice_id', null)
      .eq('status', 'completed')
      .gte('completed_at', from)
      .lte('completed_at', to)
      .order('completed_at', { ascending: true });
    if (iErr) throw iErr;

    const groups = new Map<string, B2bMarginCandidate[]>();
    for (const row of (rows ?? []) as Array<Record<string, unknown>>) {
      const partnerId = String(row.b2b_partner_id ?? '');
      const partner = partnerById.get(partnerId);
      if (!partner) continue;
      const construction = partner.construction;
      const rawRate = row.vat_rate != null ? Number(row.vat_rate) : null;
      const vatRate = rawRate === 0 || rawRate === 20 ? rawRate : (construction ? 0 : 20);
      const ttc = Math.round(Number(row.final_price ?? row.estimated_price ?? 0) * 100) / 100;
      const baseHt = vatRate > 0
        ? Math.round((ttc / (1 + vatRate / 100)) * 100) / 100
        : ttc;
      const rawMargin = Number(row.b2b_margin_ht ?? 0);
      const marginHt = Number.isFinite(rawMargin) && rawMargin > 0
        ? Math.round(rawMargin * 100) / 100
        : 0;
      const billedHt = Math.round((baseHt + marginHt) * 100) / 100;
      const vatAmount = Math.round(billedHt * (vatRate / 100) * 100) / 100;
      const totalTtc = Math.round((billedHt + vatAmount) * 100) / 100;
      const candidate: B2bMarginCandidate = {
        interventionId: String(row.id),
        trackingCode: (row.tracking_code as string | null) ?? null,
        b2bOrderReference: (row.b2b_order_reference as string | null) ?? null,
        category: (row.category as string | null) ?? null,
        completedAt: (row.completed_at as string | null) ?? null,
        finalPrice: ttc,
        vatRate,
        baseHt,
        marginHt,
        marginDefined: row.b2b_margin_defined === true,
        billedHt,
        vatAmount,
        totalTtc,
      };
      groups.set(partnerId, [...(groups.get(partnerId) ?? []), candidate]);
    }

    return activePartners
      .filter((p) => groups.has(p.id))
      .map((p) => {
        const interventions = groups.get(p.id) ?? [];
        return {
          partnerId: p.id,
          partnerName: p.name,
          unmarginedCount: interventions.filter((i) => !i.marginDefined).length,
          interventions,
        };
      });
  }

  async setB2bMargins(items: B2bMarginUpdateItem[]): Promise<void> {
    if (items.length === 0) return;
    const { error } = await db.rpc('set_interventions_b2b_margins', {
      p_items: items.map((i) => ({
        interventionId: i.interventionId,
        marginHt: i.marginHt,
        reason: i.reason ?? null,
      })),
      p_reason: null,
    });
    if (error) throw error;
  }

  async generateMonthlyInvoices(month: string): Promise<B2bMonthlyGenerationResult> {
    const { data, error } = await supabase.functions.invoke('generate-b2b-monthly-invoices', {
      body: { month },
    });
    if (error) throw error;
    if (data?.error) throw new Error(data.error);
    return {
      generated: Number(data?.generated ?? 0),
      skipped: Number(data?.skipped ?? 0),
      errors: Array.isArray(data?.errors) ? data.errors : [],
      details: Array.isArray(data?.details) ? data.details : [],
    };
  }

  async previewInvoicePdf(partnerId: string, month: string): Promise<{ pdfBase64: string; filename: string }> {
    const { data, error } = await supabase.functions.invoke('generate-b2b-invoice-pdf', {
      body: { partnerId, month },
    });
    if (error) throw error;
    if (data && data.error) throw new Error(data.error);
    return { pdfBase64: data.pdfBase64, filename: data.filename };
  }

  async getInvoicePdf(invoiceId: string): Promise<{ pdfBase64: string; filename: string }> {
    const { data, error } = await supabase.functions.invoke('generate-b2b-invoice-pdf', {
      body: { invoiceId },
    });
    if (error) throw error;
    if (data && data.error) throw new Error(data.error);
    return { pdfBase64: data.pdfBase64, filename: data.filename };
  }

  async regenerateInvoicePdf(invoiceId: string): Promise<{ pdfBase64: string; filename: string }> {
    const { data, error } = await supabase.functions.invoke('generate-b2b-invoice-pdf', {
      body: { invoiceId, regenerate: true },
    });
    if (error) throw error;
    if (data && data.error) throw new Error(data.error);
    return { pdfBase64: data.pdfBase64, filename: data.filename };
  }

  async sendInvoice(id: string): Promise<B2bInvoice> {
    const { data, error } = await supabase.functions.invoke('send-b2b-invoice-email', {
      body: { invoiceId: id },
    });
    if (error) throw error;
    if (data && data.error) throw new Error(data.error);
    return this.getInvoice(id);
  }

  async sendInvoices(month: string): Promise<{ sent: number }> {
    const invoices = await this.getInvoices(undefined, month);
    const drafts = invoices.filter((i) => i.status === 'draft');
    let sent = 0;
    for (const inv of drafts) {
      try {
        await this.sendInvoice(inv.id);
        sent++;
      } catch (e) {
        console.error('sendInvoice failed', inv.id, e);
      }
    }
    return { sent };
  }

  private async setStatus(id: string, status: B2bInvoice['status'], extra: Record<string, unknown> = {}): Promise<B2bInvoice> {
    const { error } = await db.from('b2b_invoices').update({ status, ...extra }).eq('id', id);
    if (error) throw error;
    return this.getInvoice(id);
  }

  markInvoicePaid(id: string): Promise<B2bInvoice> {
    return this.setStatus(id, 'paid', { paid_at: new Date().toISOString() });
  }

  async cancelInvoice(id: string): Promise<B2bInvoice> {
    // Libère les interventions rattachées (redeviennent « à facturer »)
    const { data: lines } = await db.from('b2b_invoices_lines').select('intervention_id').eq('invoice_id', id);
    const ids = ((lines || []) as Record<string, unknown>[]).map((l) => l.intervention_id).filter(Boolean);
    if (ids.length) await db.from('interventions').update({ b2b_invoice_id: null }).in('id', ids);
    return this.setStatus(id, 'cancelled');
  }

  // ── Portail partenaire ─────────────────────────────────────────────────────

  async getMyPartner(userId: string): Promise<B2bPartner | null> {
    const { data, error } = await db
      .from('b2b_partners')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();
    if (error) throw error;
    return data ? mapPartner(data) : null;
  }

  async getMyInterventions(userId: string, filters?: B2bPortalFilters): Promise<B2bPortalIntervention[]> {
    const partner = await this.getMyPartner(userId);
    if (!partner) return [];

    let query = db
      .from('interventions')
      .select('id, created_at, completed_at, tracking_code, category, status, title, description, address, city, postal_code, estimated_price, final_price, quote_pdf_url, invoice_pdf_url, b2b_invoice_id, client_first_name, client_last_name, b2b_order_reference, b2b_site_id, b2b_report, b2b_note, priority, quote_signed_at, accepted_at, started_at, arrived_at')
      .eq('b2b_partner_id', partner.id)
      .order('created_at', { ascending: false });
    if (filters?.status) query = query.eq('status', filters.status);
    if (filters?.from) query = query.gte('created_at', filters.from);
    if (filters?.to) query = query.lte('created_at', filters.to);

    const { data, error } = await query;
    if (error) throw error;

    const invoices = await this.getMyInvoices(userId);
    const invoicesById = new Map(invoices.map((i) => [i.id, i]));
    const q = (filters?.search || '').trim().toLowerCase();
    const rowsRaw = (data || []) as Record<string, unknown>[];
    const siteIds = [...new Set(rowsRaw.map((r) => r.b2b_site_id).filter(Boolean).map(String))];
    const siteNames = new Map<string, string>();
    if (siteIds.length > 0) {
      const { data: sites } = await db.from('b2b_sites').select('id, name').in('id', siteIds);
      for (const site of (sites || []) as Array<Record<string, unknown>>) {
        siteNames.set(String(site.id), String(site.name ?? ''));
      }
    }

    return rowsRaw
      .map((row) => {
        const invoice = row.b2b_invoice_id ? invoicesById.get(String(row.b2b_invoice_id)) : null;
        return {
          id: String(row.id),
          createdAt: String(row.created_at),
          completedAt: (row.completed_at as string) ?? null,
          trackingCode: (row.tracking_code as string) ?? null,
          category: String(row.category ?? ''),
          status: String(row.status ?? ''),
          title: String(row.title ?? ''),
          description: (row.description as string) ?? null,
          address: String(row.address ?? ''),
          city: String(row.city ?? ''),
          postalCode: String(row.postal_code ?? ''),
          estimatedPrice: (row.estimated_price as number) ?? null,
          finalPrice: (row.final_price as number) ?? null,
          quotePdfUrl: (row.quote_pdf_url as string) ?? null,
          invoicePdfUrl: (row.invoice_pdf_url as string) ?? null,
          b2bInvoiceId: (row.b2b_invoice_id as string) ?? null,
          b2bInvoiceNumber: invoice?.number ?? null,
          b2bInvoicePdfUrl: invoice?.pdfUrl ?? null,
          clientFirstName: (row.client_first_name as string) ?? null,
          clientLastName: (row.client_last_name as string) ?? null,
          b2bOrderReference: (row.b2b_order_reference as string) ?? null,
          b2bSiteId: (row.b2b_site_id as string) ?? null,
          b2bSiteName: row.b2b_site_id ? siteNames.get(String(row.b2b_site_id)) ?? null : null,
          b2bReport: (row.b2b_report as string) ?? null,
          b2bNote: (row.b2b_note as string) ?? null,
          b2bInvoiceStatus: invoice?.status ?? null,
          priority: (row.priority as string) ?? null,
          quoteSignedAt: (row.quote_signed_at as string) ?? null,
          acceptedAt: (row.accepted_at as string) ?? null,
          startedAt: (row.started_at as string) ?? null,
          arrivedAt: (row.arrived_at as string) ?? null,
        } satisfies B2bPortalIntervention;
      })
      .filter((i) => !q
        || i.title.toLowerCase().includes(q)
        || (i.trackingCode || '').toLowerCase().includes(q)
        || i.address.toLowerCase().includes(q)
        || i.city.toLowerCase().includes(q));
  }

  async getMyInvoices(userId: string): Promise<B2bInvoice[]> {
    const partner = await this.getMyPartner(userId);
    if (!partner) return [];
    return this.getInvoices(partner.id);
  }

  async createMyIntervention(userId: string, input: B2bInterventionInput): Promise<B2bPortalIntervention> {
    const partner = await this.getMyPartner(userId);
    if (!partner) throw new Error('Aucun partenaire B2B lié à ce compte');

    let latitude: number | null = null;
    let longitude: number | null = null;
    try {
      const geo = await geocodingService.geocodeAddress(input.address, input.city, input.postalCode);
      latitude = geo?.latitude ?? null;
      longitude = geo?.longitude ?? null;
    } catch (e) {
      console.warn('Geocoding failed for B2B intervention:', e);
    }

    const title = `${input.category} - ${input.address} - ${input.postalCode}`;
    const { data, error } = await db.from('interventions').insert({
      client_id: null,
      category: input.category,
      title,
      description: input.description || null,
      address: input.address,
      city: input.city,
      postal_code: input.postalCode,
      latitude,
      longitude,
      priority: input.priority || 'normal',
      status: 'new',
      is_active: true,
      client_email: input.clientEmail || null,
      client_phone: input.clientPhone,
      client_first_name: input.clientFirstName,
      client_last_name: input.clientLastName,
      billing_type: 'b2b',
      b2b_partner_id: partner.id,
      b2b_site_id: input.b2bSiteId ?? null,
      b2b_order_reference: input.b2bOrderReference || null,
      photos: input.photos && input.photos.length > 0 ? input.photos : null,
      scheduled_at: input.scheduledAt || null,
      questionnaire_answers: input.questionnaireAnswers && input.questionnaireAnswers.length > 0
        ? input.questionnaireAnswers : null,
      prix_min: input.prixMin ?? null,
      prix_max: input.prixMax ?? null,
    }).select('*').single();
    if (error) throw error;

    const row = data as Record<string, unknown>;
    recordInterventionStatusChange(String(row.id), 'new');
    supabase.functions
      .invoke('dispatch-intervention', { body: { interventionId: row.id } })
      .catch((e) => console.error('B2B auto-dispatch failed:', e));

    return {
      id: String(row.id),
      createdAt: String(row.created_at),
      completedAt: (row.completed_at as string) ?? null,
      trackingCode: (row.tracking_code as string) ?? null,
      category: String(row.category ?? ''),
      status: String(row.status ?? 'new'),
      title: String(row.title ?? ''),
      description: (row.description as string) ?? null,
      address: String(row.address ?? ''),
      city: String(row.city ?? ''),
      postalCode: String(row.postal_code ?? ''),
      estimatedPrice: (row.estimated_price as number) ?? null,
      finalPrice: (row.final_price as number) ?? null,
      quotePdfUrl: (row.quote_pdf_url as string) ?? null,
      invoicePdfUrl: (row.invoice_pdf_url as string) ?? null,
      b2bInvoiceId: null,
      b2bInvoiceNumber: null,
      b2bInvoicePdfUrl: null,
      clientFirstName: input.clientFirstName,
      clientLastName: input.clientLastName,
      b2bOrderReference: input.b2bOrderReference ?? null,
    };
  }

  async getMyDashboard(): Promise<B2bDashboardData> {
    const data = await edgeInvoke('b2b-dashboard');
    return data as B2bDashboardData;
  }

  async getMyInterventionDetail(interventionId: string): Promise<B2bInterventionDetail> {
    const data = await edgeInvoke('b2b-intervention-detail', { body: { interventionId } });
    return data as B2bInterventionDetail;
  }

  async updateMyInterventionNote(interventionId: string, note: string): Promise<B2bInterventionDetail> {
    const data = await edgeInvoke('b2b-intervention-detail', { body: { interventionId, note } });
    return data as B2bInterventionDetail;
  }

  async getMySites(userId: string): Promise<B2bSite[]> {
    const partner = await this.getMyPartner(userId);
    if (!partner) return [];
    const { data, error } = await db
      .from('b2b_sites')
      .select('*')
      .eq('partner_id', partner.id)
      .order('created_at', { ascending: false });
    if (error) throw error;
    const since = new Date();
    since.setFullYear(since.getFullYear() - 1);
    const { data: interventions } = await db
      .from('interventions')
      .select('b2b_site_id, created_at')
      .eq('b2b_partner_id', partner.id)
      .not('b2b_site_id', 'is', null)
      .gte('created_at', since.toISOString());
    const counts = new Map<string, number>();
    for (const i of (interventions || []) as Array<Record<string, unknown>>) {
      const id = String(i.b2b_site_id);
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    return ((data || []) as Record<string, unknown>[]).map((r) => mapSite(r, counts.get(String(r.id)) ?? 0));
  }

  async getSitesByPartner(partnerId: string): Promise<B2bSite[]> {
    const { data, error } = await db
      .from('b2b_sites')
      .select('*')
      .eq('partner_id', partnerId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return ((data || []) as Record<string, unknown>[]).map((r) => mapSite(r));
  }

  async createMySite(userId: string, input: B2bSiteInput): Promise<B2bSite> {
    const partner = await this.getMyPartner(userId);
    if (!partner) throw new Error('Aucun partenaire B2B lié à ce compte');
    const { data, error } = await db.from('b2b_sites').insert({
      partner_id: partner.id,
      name: input.name.trim(),
      type: input.type,
      details: input.details?.trim() || null,
      address: input.address.trim(),
      postal_code: input.postalCode?.trim() || null,
      city: input.city?.trim() || null,
      manager_name: input.managerName.trim(),
      concierge_name: input.conciergeName?.trim() || null,
      concierge_phone: input.conciergePhone?.trim() || null,
      is_active: input.isActive !== false,
      created_by: userId,
    }).select('*').single();
    if (error) throw error;
    return mapSite(data as Record<string, unknown>, 0);
  }

  async updateMySite(userId: string, id: string, input: B2bSiteInput): Promise<B2bSite> {
    const partner = await this.getMyPartner(userId);
    if (!partner) throw new Error('Aucun partenaire B2B lié à ce compte');
    const { data, error } = await db.from('b2b_sites').update({
      name: input.name.trim(),
      type: input.type,
      details: input.details?.trim() || null,
      address: input.address.trim(),
      postal_code: input.postalCode?.trim() || null,
      city: input.city?.trim() || null,
      manager_name: input.managerName.trim(),
      concierge_name: input.conciergeName?.trim() || null,
      concierge_phone: input.conciergePhone?.trim() || null,
      is_active: input.isActive !== false,
    }).eq('id', id).eq('partner_id', partner.id).select('*').maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('Site introuvable');
    return mapSite(data as Record<string, unknown>);
  }

  async deleteMySite(userId: string, id: string): Promise<void> {
    const partner = await this.getMyPartner(userId);
    if (!partner) throw new Error('Aucun partenaire B2B lié à ce compte');
    const { error } = await db.from('b2b_sites').delete().eq('id', id).eq('partner_id', partner.id);
    if (error) throw error;
  }

  async createInvoicePaymentIntent(invoiceId: string): Promise<B2bInvoicePaymentIntent> {
    const data = await edgeInvoke('create-b2b-invoice-payment-intent', { body: { invoiceId } });
    return data as B2bInvoicePaymentIntent;
  }

  async confirmInvoicePayment(invoiceId: string, paymentIntentId: string): Promise<{ paid: boolean; paidAt?: string }> {
    const data = await edgeInvoke('confirm-b2b-invoice-payment', { body: { invoiceId, paymentIntentId } });
    return data as { paid: boolean; paidAt?: string };
  }

  async getMySecuritySettings(): Promise<B2bSecuritySettings> {
    const data = await edgeInvoke('b2b-security', { body: { action: 'get' } });
    return data as B2bSecuritySettings;
  }

  async toggleResetEmail(enabled: boolean): Promise<B2bSecuritySettings> {
    const data = await edgeInvoke('b2b-security', { body: { action: 'toggle-reset-email', enabled } });
    return data as B2bSecuritySettings;
  }

  async requestEmailChange(newEmail: string): Promise<{ sent: boolean; expiresAt: string }> {
    const data = await edgeInvoke('b2b-security', { body: { action: 'request-email-change', newEmail } });
    return data as { sent: boolean; expiresAt: string };
  }

  async confirmEmailChange(code: string): Promise<{ contactEmail: string }> {
    const data = await edgeInvoke('b2b-security', { body: { action: 'confirm-email-change', code } });
    return data as { contactEmail: string };
  }

  async getNotificationRecipients(): Promise<B2bNotificationRecipient[]> {
    const { data, error } = await db
      .from('b2b_notification_recipients')
      .select('id, action, email, created_at')
      .order('action', { ascending: true })
      .order('email', { ascending: true });
    if (error) throw error;
    return ((data || []) as Array<Record<string, unknown>>).map((r) => ({
      id: String(r.id),
      action: (r.action as B2bNotificationAction) ?? 'contact',
      email: String(r.email ?? ''),
      createdAt: (r.created_at as string) ?? undefined,
    }));
  }

  async addNotificationRecipient(action: B2bNotificationAction, email: string): Promise<B2bNotificationRecipient> {
    const cleaned = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) throw new Error('Adresse email invalide');
    const { data, error } = await db
      .from('b2b_notification_recipients')
      .insert({ action, email: cleaned })
      .select('id, action, email, created_at')
      .single();
    if (error) {
      if ((error as { code?: string }).code === '23505') throw new Error('Cet email est déjà destinataire pour cette action');
      throw error;
    }
    return {
      id: String((data as Record<string, unknown>).id),
      action: (data as Record<string, unknown>).action as B2bNotificationAction,
      email: String((data as Record<string, unknown>).email ?? ''),
      createdAt: (data as Record<string, unknown>).created_at as string | undefined,
    };
  }

  async updateNotificationRecipient(id: string, email: string): Promise<B2bNotificationRecipient> {
    const cleaned = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) throw new Error('Adresse email invalide');
    const { data, error } = await db
      .from('b2b_notification_recipients')
      .update({ email: cleaned, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('id, action, email, created_at')
      .single();
    if (error) {
      if ((error as { code?: string }).code === '23505') throw new Error('Cet email est déjà destinataire pour cette action');
      throw error;
    }
    return {
      id: String((data as Record<string, unknown>).id),
      action: (data as Record<string, unknown>).action as B2bNotificationAction,
      email: String((data as Record<string, unknown>).email ?? ''),
      createdAt: (data as Record<string, unknown>).created_at as string | undefined,
    };
  }

  async deleteNotificationRecipient(id: string): Promise<void> {
    const { error } = await db.from('b2b_notification_recipients').delete().eq('id', id);
    if (error) throw error;
  }

  async createAccess(partner: B2bPartner, createdBy?: string): Promise<B2bAccessCredentials> {
    const data = await edgeInvoke('create-b2b-user', {
      body: {
        b2bPartnerId: partner.id,
        email: partner.contactEmail,
        firstName: partner.contactFirstname,
        lastName: partner.contactLastname,
        phone: partner.contactPhone,
        createdBy,
      },
    });
    return {
      userId: data.userId,
      email: data.email,
      tempPassword: data.tempPassword,
    };
  }

  async resendAccess(partner: B2bPartner): Promise<{ email: string }> {
    const data = await edgeInvoke('resend-b2b-access', {
      body: { b2bPartnerId: partner.id },
    });
    return { email: data.email };
  }
  // ── Compte de test / interventions de test ──────────────────────────────────

  async createMyTestIntervention(
    _userId: string,
    input: B2bInterventionInput,
  ): Promise<{ id: string; reference: string; createdAt: string }> {
    const data = await edgeInvoke('submit-b2b-test-intervention', { body: { ...input } });
    return {
      id: String((data as Record<string, unknown>).id ?? ''),
      reference: String((data as Record<string, unknown>).reference ?? ''),
      createdAt: String((data as Record<string, unknown>).createdAt ?? ''),
    };
  }

  async getMyTestInterventions(_userId: string): Promise<B2bTestIntervention[]> {
    const { data, error } = await db
      .from('b2b_test_interventions')
      .select('*, b2b_partners(company_name)')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return ((data || []) as Array<Record<string, unknown>>).map(mapTestIntervention);
  }

  async getMyTestIntervention(_userId: string, id: string): Promise<B2bTestIntervention> {
    const { data, error } = await db
      .from('b2b_test_interventions')
      .select('*, b2b_partners(company_name)')
      .eq('id', id)
      .single();
    if (error) throw error;
    return mapTestIntervention(data as Record<string, unknown>);
  }

  async getTestInterventions(filters?: {
    search?: string;
    partnerId?: string;
    category?: string;
  }): Promise<B2bTestIntervention[]> {
    let query = db
      .from('b2b_test_interventions')
      .select('*, b2b_partners(company_name)')
      .order('created_at', { ascending: false });
    if (filters?.partnerId) query = query.eq('partner_id', filters.partnerId);
    if (filters?.category) query = query.eq('category', filters.category);
    const { data, error } = await query;
    if (error) throw error;
    const rows = ((data || []) as Array<Record<string, unknown>>).map(mapTestIntervention);
    const q = (filters?.search || '').trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => [
      r.reference, r.partnerName, r.title, r.address, r.city,
      r.clientFirstName, r.clientLastName, r.b2bOrderReference,
    ].some((v) => (v ?? '').toLowerCase().includes(q)));
  }

  async deleteTestIntervention(id: string): Promise<void> {
    await edgeInvoke('delete-b2b-test-intervention', { body: { id } });
  }

  // ── Onglet Prospects (demandes de qualification) ────────────────────────────

  async getQualificationRequests(): Promise<B2bQualificationRequest[]> {
    const data = await edgeInvoke('b2b-qualification-admin', {
      body: { action: 'list' },
    });
    const rows = Array.isArray((data as { requests?: unknown }).requests)
      ? (data as { requests: Array<Record<string, unknown>> }).requests
      : [];
    return rows.map((r) => ({
      id: String(r.id),
      reference: String(r.reference ?? ''),
      firstName: String(r.firstName ?? ''),
      lastName: String(r.lastName ?? ''),
      fullName: String(r.fullName ?? ''),
      siret: String(r.siret ?? ''),
      companyName: (r.companyName as string) ?? null,
      companyCity: (r.companyCity as string) ?? null,
      companyPostalCode: (r.companyPostalCode as string) ?? null,
      phone: String(r.phone ?? ''),
      email: String(r.email ?? ''),
      activityType: (r.activityType as B2bActivityType) ?? null,
      managedSitesCount: (r.managedSitesCount as B2bManagedSitesCount) ?? null,
      status: r.status as B2bQualificationRequest['status'],
      verifiedAt: (r.verifiedAt as string) ?? null,
      codeVerifiedAt: (r.codeVerifiedAt as string) ?? null,
      profileCompletedAt: (r.profileCompletedAt as string) ?? null,
      reviewedBy: (r.reviewedBy as string) ?? null,
      reviewedAt: (r.reviewedAt as string) ?? null,
      rejectionReason: (r.rejectionReason as string) ?? null,
      createdAt: String(r.createdAt ?? ''),
      updatedAt: String(r.updatedAt ?? ''),
      resendAvailableAt: (r.resendAvailableAt as string) ?? null,
    }));
  }

  async approveQualificationRequest(
    id: string,
    partner: B2bPartnerInput,
  ): Promise<B2bAccessCredentials & { partnerId: string }> {
    const data = await edgeInvoke('b2b-qualification-admin', {
      body: { action: 'approve', id, partner },
    });
    return {
      partnerId: String((data as Record<string, unknown>).partnerId ?? ''),
      userId: String((data as Record<string, unknown>).userId ?? ''),
      email: String((data as Record<string, unknown>).email ?? ''),
      tempPassword: String((data as Record<string, unknown>).tempPassword ?? ''),
    };
  }

  async rejectQualificationRequest(id: string, reason: string): Promise<void> {
    await edgeInvoke('b2b-qualification-admin', {
      body: { action: 'reject', id, reason },
    });
  }

  async resendQualificationRequestEmail(id: string): Promise<{ sent: boolean; resendAvailableAt: string }> {
    const data = await edgeInvoke('b2b-qualification-admin', {
      body: { action: 'resend-email', id },
    });
    return {
      sent: Boolean((data as Record<string, unknown>).sent),
      resendAvailableAt: String((data as Record<string, unknown>).resendAvailableAt ?? ''),
    };
  }
}

export const b2bService = new SupabaseB2bService();