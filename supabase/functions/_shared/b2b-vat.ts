/**
 * Règle TVA des documents B2B : 20 % par défaut, autoliquidation (0 %) pour les
 * partenaires « entreprise de construction ».
 */
export const B2B_VAT_RATE = 20;
export const B2B_VAT_DIVISOR = 1.2;

export interface B2bVat {
    vatAmount: number;
    totalTtc: number;
    vatRate: number;
    vatExempt: boolean;
}

/** Taux B2B explicite (devis) : 0 ou 20. Fallback règle construction. */
export function resolveB2bVatRate(rate: number | null | undefined, constructionCompany: boolean): number {
  if (rate != null && Number.isFinite(Number(rate))) {
    const value = Number(rate);
    if (value === 0 || value === B2B_VAT_RATE) return value;
  }
  return constructionCompany ? 0 : B2B_VAT_RATE;
}

export function computeVatAtRate(totalHt: number, rate: number): B2bVat {
  const base = Math.round(Number(totalHt ?? 0) * 100) / 100;
  const vatRate = Number(rate ?? 0);
  const vatAmount = Math.round(base * (vatRate / 100) * 100) / 100;
  const totalTtc = Math.round((base + vatAmount) * 100) / 100;
  return { vatAmount, totalTtc, vatRate, vatExempt: vatRate === 0 };
}

export function toHtFromTtcAtRate(ttc: number, rate: number): number {
  const value = Math.round(Number(ttc ?? 0) * 100) / 100;
  const vatRate = Number(rate ?? 0);
  if (vatRate <= 0) return value;
  return Math.round((value / (1 + vatRate / 100)) * 100) / 100;
}

export function computeB2bVat(totalHt: number, constructionCompany: boolean): B2bVat {
    const base = Math.round(Number(totalHt ?? 0) * 100) / 100;
    const vatExempt = constructionCompany === true;

    if (vatExempt) {
        return { vatAmount: 0, totalTtc: base, vatRate: 0, vatExempt: true };
    }

    const vatAmount = Math.round(base * (B2B_VAT_RATE / 100) * 100) / 100;
    const totalTtc = Math.round((base + vatAmount) * 100) / 100;
    return { vatAmount, totalTtc, vatRate: B2B_VAT_RATE, vatExempt: false };
}

/**
 * Convertit un montant TTC (prix final/estimé d'une intervention) en HT.
 * Autoliquidation (construction) : TVA 0 %, donc HT = TTC.
 */
export function toB2bHtFromTtc(ttc: number, constructionCompany: boolean): number {
  const value = Math.round(Number(ttc ?? 0) * 100) / 100;
  if (constructionCompany === true) return value;
  return Math.round((value / B2B_VAT_DIVISOR) * 100) / 100;
}
