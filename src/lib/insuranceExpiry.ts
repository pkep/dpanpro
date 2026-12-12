export const INSURANCE_EXPIRY_WARNING_DAYS = 60;
export const INSURANCE_DEACTIVATION_DAYS = 15;
export const INSURANCE_DEACTIVATION_OFFSET_DAYS = INSURANCE_DEACTIVATION_DAYS + 1;

const DAY_MS = 24 * 60 * 60 * 1000;

export interface InsuranceExpiryStatus {
  expired: boolean;
  daysRemaining: number;
  daysSinceExpiry: number;
  deactivationDate: string | null;
  deactivationInDays: number | null;
  expiringSoon: boolean;
}

function toDateOnly(value: string | Date): Date | null {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    return new Date(Date.UTC(value.getFullYear(), value.getMonth(), value.getDate()));
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim());
  if (!match) return null;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function diffDays(a: Date, b: Date): number {
  return Math.round((a.getTime() - b.getTime()) / DAY_MS);
}

export function insuranceExpiryStatus(
  expiryDate: string | null | undefined,
  today: Date = new Date(),
): InsuranceExpiryStatus | null {
  const expiry = expiryDate ? toDateOnly(expiryDate) : null;
  const current = toDateOnly(today);
  if (!expiry || !current) return null;

  const daysRemaining = diffDays(expiry, current);
  const expired = daysRemaining < 0;
  const daysSinceExpiry = expired ? Math.abs(daysRemaining) : 0;
  const deactivation = expired
    ? new Date(expiry.getTime() + INSURANCE_DEACTIVATION_OFFSET_DAYS * DAY_MS)
    : null;

  return {
    expired,
    daysRemaining,
    daysSinceExpiry,
    deactivationDate: deactivation ? formatDateOnly(deactivation) : null,
    deactivationInDays: deactivation ? diffDays(deactivation, current) : null,
    expiringSoon: !expired && daysRemaining <= INSURANCE_EXPIRY_WARNING_DAYS,
  };
}
