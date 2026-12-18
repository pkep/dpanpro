/**
 * Auth Operations Service Interface
 * Handles password hashing, verification, and reset operations
 */

export interface IAuthOperationsService {
  /**
   * Hash a password securely
   */
  hashPassword(password: string): Promise<string>;

  /**
   * Verify a password against a hash
   */
  verifyPassword(email: string, password: string): Promise<boolean>;

  /**
   * Request a password reset email
   */
  requestPasswordReset(email: string): Promise<void>;

  /**
   * Reset password with token
   */
  resetPassword(token: string, newPassword: string): Promise<void>;

  /**
   * Update user password with hash and clear must_change_password flag
   * Used when forcing password change at first login
   * @param userId - The user ID
   * @param newPassword - The new plaintext password (hashed server-side)
   */
  updateUserPassword(userId: string, newPassword: string): Promise<void>;
}

