import type { IQuotesService, QuoteLine, QuoteInput, QuoteSummary, Service } from '@/services/interfaces/quotes.interface';
import { springHttp } from './http-client';

export class SpringQuotesService implements IQuotesService {
  generateQuoteLines(service: Service, multiplier: number, isMultiplierEnabled?: boolean): QuoteInput[] {
    const effectiveMultiplier = (isMultiplierEnabled ?? true) ? multiplier : 1;
    return [
      {
        lineType: 'displacement',
        label: 'Déplacement technicien',
        basePrice: service.displacementPrice,
        multiplier: effectiveMultiplier,
      },
      {
        lineType: 'security',
        label: 'Mise en sécurité',
        basePrice: service.securityPrice,
        multiplier: effectiveMultiplier,
      },
    ];
  }

  calculateTotalHT(lines: QuoteInput[]): number {
    return lines.reduce((sum, line) => sum + line.basePrice * line.multiplier, 0);
  }

   getVatRate(service: Service, isCompany: boolean): number {
     return isCompany ? service.vatRateProfessional : service.vatRateIndividual;
   }

   calculateQuoteSummary(service: Service, multiplier: number, isCompany: boolean, isMultiplierEnabled?: boolean): QuoteSummary {
     const lines = this.generateQuoteLines(service, multiplier, isMultiplierEnabled);
     const totalHT = this.calculateTotalHT(lines);
     const vatRate = this.getVatRate(service, isCompany);
     const vatAmount = totalHT * vatRate;
     const totalTTC = totalHT + vatAmount;
     return { lines, totalHT, vatRate, vatAmount, totalTTC };
   }

   // GET /quotes/lines/{interventionId}
   async getQuoteLines(interventionId: string): Promise<QuoteLine[]> {
     return springHttp.get(`/quotes/lines/${interventionId}`);
   }

   /**
    * Ids des interventions ayant au moins une ligne de devis (batch).
    * Pas d'endpoint batch côté gateway : on interroge chaque intervention.
    */
   async getInterventionIdsWithQuoteLines(interventionIds: string[]): Promise<Set<string>> {
     const results = await Promise.all(
       interventionIds.map(async (id) => ({
         id,
         lines: await this.getQuoteLines(id).catch(() => [] as QuoteLine[]),
       })),
     );
     return new Set(results.filter((r) => r.lines.length > 0).map((r) => r.id));
   }

   // POST /quotes/lines/{interventionId}
   async saveQuoteLines(interventionId: string, lines: QuoteInput[], _options?: { skipB2bCapCheck?: boolean }): Promise<QuoteLine[]> {
     // Spring applique le bypass plafond B2B automatiquement pour ADMIN/MANAGER côté serveur.
     return springHttp.post(`/quotes/lines/${interventionId}`, { lines });
   }
}
