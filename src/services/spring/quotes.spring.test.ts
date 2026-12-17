import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SpringQuotesService } from './quotes.spring';
import { springHttp } from './http-client';
import type { Service, QuoteLine, QuoteInput } from '@/services/interfaces/quotes.interface';

vi.mock('./http-client', () => ({ springHttp: { get: vi.fn(), post: vi.fn() } }));
vi.mock('@/integrations/supabase/client', () => { throw new Error('Spring quotes must not import the Cloud client'); });

describe('Spring quote backend isolation', () => {
  beforeEach(() => vi.clearAllMocks());
  it('reads and saves using only the existing Spring endpoints', async () => {
    const service = new SpringQuotesService();
    const lines: QuoteInput[] = [{ lineType: 'repair', label: 'Réparation', basePrice: 100, multiplier: 1 }];
    vi.mocked(springHttp.get).mockResolvedValue([]);
    vi.mocked(springHttp.post).mockResolvedValue([]);
    await service.getQuoteLines('spring-id');
    await service.saveQuoteLines('spring-id', lines);
    expect(springHttp.get).toHaveBeenCalledWith('/interventions/spring-id/quotes/lines');
    expect(springHttp.post).toHaveBeenCalledWith('/interventions/spring-id/quotes/lines', { lines });
  });
  it('finds ids with lines through Spring and deduplicates requested ids', async () => {
    vi.mocked(springHttp.get).mockImplementation(async (path) => path.includes('/with-lines/') ? [{} as QuoteLine] : []);
    expect(await new SpringQuotesService().getInterventionIdsWithQuoteLines(['with-lines', 'empty', 'with-lines'])).toEqual(new Set(['with-lines']));
    expect(springHttp.get).toHaveBeenCalledTimes(2);
  });
  it('preserves configured tax rates and optional emergency multipliers', () => {
    const service = new SpringQuotesService();
    const catalog = { displacementPrice: 50, securityPrice: 0, vatRateIndividual: 10, vatRateProfessional: 20 } as Service;
    expect(service.calculateQuoteSummary(catalog, 1.6, false)).toMatchObject({ totalHT: 80, vatAmount: 8, totalTTC: 88 });
    expect(service.calculateQuoteSummary(catalog, 1.6, true, false)).toMatchObject({ totalHT: 50, vatAmount: 10, totalTTC: 60 });
  });
});