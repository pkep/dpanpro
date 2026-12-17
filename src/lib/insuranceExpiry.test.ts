import { describe, expect, it } from 'vitest';
import { insuranceExpiryStatus } from './insuranceExpiry';
import { insuranceStatus, parseDateOnly, preExpiryMilestone, postExpiryMilestone } from '../../supabase/functions/_shared/insurance-expiry.ts';

describe('insurance function compatibility', () => {
  it('keeps the existing grace period through day 15 and deactivates from day 16', () => {
    const expiry = parseDateOnly('2026-12-01')!;
    for (const day of [1, 10, 15, 16, 17]) {
      const today = parseDateOnly(`2026-12-${String(1 + day).padStart(2, '0')}`)!;
      expect(insuranceStatus(expiry, today)).toEqual(insuranceExpiryStatus('2026-12-01', today));
    }
    expect(postExpiryMilestone(15)).toBe('EXPIRED_J15');
    expect(postExpiryMilestone(16)).toBe('DEACTIVATED');
    expect(postExpiryMilestone(17)).toBe('DEACTIVATED');
    expect(insuranceStatus(expiry, parseDateOnly('2026-12-16')!).deactivationDate).toBe('2026-12-17');
  });
  it('matches pre-expiry reminder milestones in the supplied email template', () => {
    const expiry = parseDateOnly('2026-12-31')!;
    expect(preExpiryMilestone(parseDateOnly('2026-12-01')!, expiry)).toBe('J30');
    expect(preExpiryMilestone(parseDateOnly('2026-12-17')!, expiry)).toBe('J14');
    expect(preExpiryMilestone(parseDateOnly('2026-12-29')!, expiry)).toBe('J2');
    expect(preExpiryMilestone(parseDateOnly('2026-12-28')!, expiry)).toBeNull();
  });
  it('matches post-expiry reminder milestones without deactivating early', () => {
    expect(postExpiryMilestone(1)).toBe('EXPIRED_J1');
    expect(postExpiryMilestone(10)).toBe('EXPIRED_J10');
    expect(postExpiryMilestone(14)).toBeNull();
    expect(postExpiryMilestone(0)).toBeNull();
    expect(parseDateOnly('not-a-date')).toBeNull();
  });
});