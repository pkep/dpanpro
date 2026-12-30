import { describe, expect, it } from 'vitest';
import {
  hasValidPassword,
  isProfileComplete,
  isProfileFieldRequired,
  missingRequiredFields,
  PENDING_PASSWORD_RESET,
} from './technicianProfileCompleteness';

describe('profile completeness helper compatibility', () => {
  it('treats bank holder and bank name as optional, IBAN and BIC as required', () => {
    expect(isProfileFieldRequired('bankAccountHolder')).toBe(false);
    expect(isProfileFieldRequired('bankName')).toBe(false);
    expect(isProfileFieldRequired('iban')).toBe(true);
    expect(isProfileFieldRequired('bic')).toBe(true);
  });

  it('keeps a profile complete when only optional fields are missing', () => {
    const missing = ['bankAccountHolder', 'bankName'];
    expect(missingRequiredFields(missing)).toEqual([]);
    expect(isProfileComplete(missing)).toBe(true);
  });

  it('reports a profile incomplete when a required field is missing', () => {
    expect(missingRequiredFields(['iban', 'bankName'])).toEqual(['iban']);
    expect(isProfileComplete(['iban'])).toBe(false);
  });

  it('rejects the pending-password sentinel and blank password hashes', () => {
    expect(hasValidPassword(PENDING_PASSWORD_RESET)).toBe(false);
    expect(hasValidPassword('  ')).toBe(false);
    expect(hasValidPassword('a1b2c3d4e5f6')).toBe(true);
  });
});
