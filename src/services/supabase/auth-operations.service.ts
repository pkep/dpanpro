import { supabase } from '@/integrations/supabase/client';
import type { IAuthOperationsService } from '@/services/interfaces/auth-operations.interface';

class SupabaseAuthOperationsService implements IAuthOperationsService {
  async hashPassword(password: string): Promise<string> {
    const { data, error } = await supabase.functions.invoke('hash-password', {
      body: { password },
    });
    if (error) throw error;
    return data?.hash || '';
  }

  async verifyPassword(email: string, password: string): Promise<boolean> {
    const { data, error } = await supabase.functions.invoke('verify-password', {
      body: { email, password },
    });
    if (error) throw error;
    return data?.valid ?? false;
  }

  async requestPasswordReset(email: string): Promise<void> {
    const { error } = await supabase.functions.invoke('request-password-reset', {
      body: { email },
    });
    if (error) throw error;
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    const { error } = await supabase.functions.invoke('reset-password', {
      body: { token, newPassword },
    });
    if (error) throw error;
  }

  /**
   * Update user password with hash and clear must_change_password flag
   * Used when forcing password change at first login
   */
  async updateUserPassword(_userId: string, newPassword: string): Promise<void> {
    const { data, error } = await supabase.functions.invoke('auth-password', {
      body: { action: 'set', newPassword },
    });
    if (error) throw error;
    if (data?.error) throw new Error(data.error);
  }
}

export const supabaseAuthOperationsService = new SupabaseAuthOperationsService();

