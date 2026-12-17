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

export function parseDateOnly(value: string | Date): Date | null {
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
  const expiry = expiryDate ? parseDateOnly(expiryDate) : null;
  const current = parseDateOnly(today);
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

/** Date-only adapters for the insurance notification functions. */
export function todayDateOnly(): Date {
  return parseDateOnly(new Date())!;
}

export function insuranceStatus(expiry: Date, today: Date = todayDateOnly()): InsuranceExpiryStatus {
  return insuranceExpiryStatus(formatDateOnly(expiry), today)!;
}

export function preExpiryMilestone(today: Date, expiry: Date): "J30" | "J14" | "J2" | null {
  const days = diffDays(expiry, today);
  if (days === 30) return "J30";
  if (days === 14) return "J14";
  if (days === 2) return "J2";
  return null;
}

export function postExpiryMilestone(daysSinceExpiry: number): "EXPIRED_J1" | "EXPIRED_J10" | "EXPIRED_J15" | "DEACTIVATED" | null {
  if (daysSinceExpiry >= INSURANCE_DEACTIVATION_OFFSET_DAYS) return "DEACTIVATED";
  if (daysSinceExpiry === 15) return "EXPIRED_J15";
  if (daysSinceExpiry === 10) return "EXPIRED_J10";
  if (daysSinceExpiry === 1) return "EXPIRED_J1";
  return null;
}
