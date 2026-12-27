export interface PaymentQuoteLineAmount {
  calculatedPrice: number;
}

export interface PaymentApprovedModificationAmount {
  totalAdditionalAmount: number;
}

export interface PaymentTotals {
  totalHt: number;
  vatAmount: number;
  totalTtc: number;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function computeQuoteTotals(
  lines: PaymentQuoteLineAmount[],
  approvedModifications: PaymentApprovedModificationAmount[],
  vatRate: number,
): PaymentTotals {
  const totalHt = round2(
    lines.reduce((sum, line) => sum + Number(line.calculatedPrice ?? 0), 0)
    + approvedModifications.reduce((sum, mod) => sum + Number(mod.totalAdditionalAmount ?? 0), 0),
  );
  const vatAmount = round2(totalHt * (vatRate / 100));
  return {
    totalHt,
    vatAmount,
    totalTtc: round2(totalHt + vatAmount),
  };
}
