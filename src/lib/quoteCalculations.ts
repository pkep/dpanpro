import type { QuoteInput, QuoteSummary, Service } from "@/services/interfaces/quotes.interface";

const QUOTE_LINES_CONFIG: Record<'displacement' | 'security' | 'repair', { label: string }> = {
  displacement: { label: 'Déplacement technicien' },
  security: { label: 'Mise en sécurité' },
  repair: { label: 'Dépannage' },
};

export class QuoteCalculations {
  /**
   * Generate quote lines for an intervention based on service prices and multiplier
   * Only includes lines with a price > 0
   */
  generateQuoteLines(service: Service, multiplier: number, isMultiplierEnabled: boolean = true): QuoteInput[] {
    const lines: QuoteInput[] = [];
    const effectiveMultiplier = isMultiplierEnabled ? multiplier : 1;

    // Add displacement line if price > 0
    if (service.displacementPrice > 0) {
      lines.push({
        lineType: 'displacement',
        label: QUOTE_LINES_CONFIG.displacement.label,
        basePrice: service.displacementPrice,
        multiplier: effectiveMultiplier,
      });
    }

    // Add security line if price > 0
    if (service.securityPrice > 0) {
      lines.push({
        lineType: 'security',
        label: QUOTE_LINES_CONFIG.security.label,
        basePrice: service.securityPrice,
        multiplier: effectiveMultiplier,
      });
    }

    return lines;
  }

  /**
   * Calculate total HT from quote lines
   */
  calculateTotalHT(lines: QuoteInput[]): number {
    return lines.reduce((sum, line) => {
      return sum + Math.round(line.basePrice * line.multiplier * 100) / 100;
    }, 0);
  }

  /**
   * Get VAT rate based on client type
   */
  getVatRate(service: Service, isCompany: boolean): number {
    return isCompany ? service.vatRateProfessional : service.vatRateIndividual;
  }

  /**
   * Calculate complete quote summary with HT, VAT and TTC
   */
  calculateQuoteSummary(service: Service, multiplier: number, isCompany: boolean, isMultiplierEnabled: boolean = true): QuoteSummary {
    const lines = this.generateQuoteLines(service, multiplier, isMultiplierEnabled);
    const totalHT = this.calculateTotalHT(lines);
    const vatRate = this.getVatRate(service, isCompany);
    const vatAmount = Math.round(totalHT * (vatRate / 100) * 100) / 100;
    const totalTTC = Math.round((totalHT + vatAmount) * 100) / 100;

    return {
      lines,
      totalHT,
      vatRate,
      vatAmount,
      totalTTC,
    };
  }

}
