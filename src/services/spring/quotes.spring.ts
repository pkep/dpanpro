import { springHttp } from './http-client';

import { QuoteCalculations } from '@/lib/quoteCalculations';
import type { IQuotesService, QuoteLine, QuoteInput } from '@/services/interfaces/quotes.interface';
export type { QuoteLine } from '@/services/interfaces/quotes.interface';
export type QuoteLineInput = QuoteInput;

export class SpringQuotesService extends QuoteCalculations implements IQuotesService {
  // GET /interventions/{id}/quotes/lines
  async getQuoteLines(interventionId: string): Promise<QuoteLine[]> {
    return springHttp.get(`/interventions/${interventionId}/quotes/lines`);
  }

  // POST /interventions/{id}/quotes/lines
  async saveQuoteLines(interventionId: string, lines: QuoteLineInput[]): Promise<QuoteLine[]> {
    return springHttp.post(`/interventions/${interventionId}/quotes/lines`, { lines });
  }

  async getInterventionIdsWithQuoteLines(interventionIds: string[]): Promise<Set<string>> {
    const ids = [...new Set(interventionIds)];
    const matches = new Set<string>();
    // Use the existing Spring endpoint, in small batches to bound concurrency.
    for (let offset = 0; offset < ids.length; offset += 5) {
      const batch = ids.slice(offset, offset + 5);
      const results = await Promise.all(batch.map((id) => this.getQuoteLines(id)));
      results.forEach((lines, index) => {
        if (lines.length > 0) matches.add(batch[index]);
      });
    }
    return matches;
  }

  // POST /interventions/{id}/quotes/sign
  async signQuote(interventionId: string, signatureData: string): Promise<void> {
    await springHttp.post(`/interventions/${interventionId}/quotes/sign`, { signatureData });
  }
}
