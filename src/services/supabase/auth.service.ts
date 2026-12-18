import { supabase } from '@/integrations/supabase/client';
import { sessionManager } from '@/services/session/session-manager';
import type { IAuthService } from '@/services/interfaces/auth.interface';
import type { User, UserRole, LoginCredentials, RegisterCredentials, AuthResponse, OAuthProvider } from '@/types/auth.types';
import type { OAuthFlow } from '@/services/interfaces/auth.interface';
import type { DbUser, DbUserInsert } from '@/types/database.types';
import type { Tables, TablesInsert } from '@/integrations/supabase/types';

// Service d'authentification - Gestion des utilisateurs dans le schéma public
class AuthService implements IAuthService {
  private currentUser: User | null = null;
  private listeners: Set<(user: User | null) => void> = new Set();

  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    try {
      const { data: result, error } = await supabase.functions.invoke('auth-login', {
        body: { email: credentials.email.toLowerCase(), password: credentials.password },
      });
      if (error) throw error;
      if (!result?.success || !result?.user) {
        return {
          success: false,
          error: result?.error || 'Email ou mot de passe incorrect',
          requiresEmailVerification: result?.requiresEmailVerification,
        };
      }
      if (result.accessToken && result.refreshToken) {
        const { error: sessionError } = await supabase.auth.setSession({
          access_token: result.accessToken,
          refresh_token: result.refreshToken,
        });
        if (sessionError) throw sessionError;
      }
      localStorage.removeItem('depanpro_token');
      const user = this.mapDbUserToUser(result.user as unknown as DbUser);
      this.currentUser = user;
      this.notifyListeners();
      localStorage.setItem('depanpro_user', JSON.stringify(user));
      return { success: true, user };
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: 'Erreur de connexion' };
    }
  }

  async register(credentials: RegisterCredentials): Promise<AuthResponse> {
    try {
      const { data: result, error } = await supabase.functions.invoke('auth-register', {
        body: credentials,
      });
      if (error) throw error;
      if (!result?.success || !result?.user) {
        return { success: false, error: result?.error || "Erreur lors de la création du compte" };
      }
      const user = this.mapDbUserToUser(result.user as unknown as DbUser);
      return { success: true, user, requiresEmailVerification: true };
    } catch (error) {
      console.error('Register error:', error);
      return { success: false, error: "Erreur lors de l'inscription" };
    }
  }

  // ── OAuth (CUSTOMER only) — redirect flow via Supabase Auth ──
  getOAuthFlow(): OAuthFlow { return 'redirect'; }

  private oauthProvidersCache: Promise<Record<OAuthProvider, boolean>> | null = null;

  /**
   * Supabase Auth exposes its enabled external providers on the public settings endpoint
   * GET {SUPABASE_URL}/auth/v1/settings → { external: { google: true, facebook: false, ... } }.
   * Cached for the page lifetime; any failure → no provider (buttons hidden).
   */
  getOAuthProviders(): Promise<Record<OAuthProvider, boolean>> {
    if (this.oauthProvidersCache) return this.oauthProvidersCache;
    this.oauthProvidersCache = (async () => {
      const none: Record<OAuthProvider, boolean> = { google: false, facebook: false };
      const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
      const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
      if (!url || !key) return none;
      try {
        const res = await fetch(`${url.replace(/\/$/, '')}/auth/v1/settings`, { headers: { apikey: key } });
        if (!res.ok) return none;
        const json = await res.json();
        const ext = json?.external ?? {};
        return { google: ext.google === true, facebook: ext.facebook === true };
      } catch {
        return none;
      }
    })();
    return this.oauthProvidersCache;
  }

  async startOAuth(provider: OAuthProvider, redirectTo?: string): Promise<void> {
    const target = redirectTo || `${window.location.origin}/auth/callback`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: target,
        // ask Google for a refreshable, email-scoped session; FB: email is requested by default
        queryParams: provider === 'google' ? { access_type: 'offline', prompt: 'select_account' } : undefined,
        scopes: provider === 'facebook' ? 'email,public_profile' : undefined,
      },
    });
    if (error) throw new Error(error.message);
  }

  /**
   * /auth/callback: Supabase Auth has already exchanged the code for a session.
   * We enforce the CUSTOMER-only rule and create/link public.users through the
   * SECURITY DEFINER RPC oauth_upsert_customer (see deploy-package-supabase/scripts/users-oauth-providers.sql).
   */
  async completeOAuthCallback(): Promise<AuthResponse> {
    try {
      const { data: { session }, error } = await supabase.auth.getSession();
      if (error) return { success: false, error: error.message };
      if (!session?.user) return { success: false, error: 'Connexion annulée ou expirée' };

      const au = session.user;
      const provider = (au.app_metadata?.provider as OAuthProvider | undefined) ?? 'google';
      if (provider !== 'google' && provider !== 'facebook') {
        await supabase.auth.signOut();
        return { success: false, error: 'Provider non supporté' };
      }
      const meta: any = au.user_metadata || {};
      const identity = (au.identities || []).find(i => i.provider === provider);
      const providerId: string = identity?.id || meta.provider_id || meta.sub || au.id;
      const email: string | undefined = au.email || meta.email;
      if (!email) {
        await supabase.auth.signOut();
        return { success: false, error: `Votre compte ${provider === 'google' ? 'Google' : 'Facebook'} ne partage pas d'adresse e-mail.` };
      }
      const fullName: string = meta.full_name || meta.name || '';
      const firstName: string = meta.given_name || meta.first_name || fullName.split(' ')[0] || '';
      const lastName: string = meta.family_name || meta.last_name || fullName.split(' ').slice(1).join(' ') || '';
      const avatarUrl: string | null = meta.avatar_url || meta.picture || null;

      const { data: row, error: rpcError } = await (supabase as any).rpc('oauth_upsert_customer', {
        p_auth_user_id: au.id,
        p_provider: provider,
        p_provider_id: providerId,
        p_email: email,
        p_first_name: firstName,
        p_last_name: lastName,
        p_avatar_url: avatarUrl,
      });
      if (rpcError) {
        await supabase.auth.signOut();
        const msg: string = rpcError.message || '';
        if (msg.startsWith('ROLE_NOT_ALLOWED')) {
          return { success: false, error: 'Ce compte est associé à un autre rôle — veuillez vous connecter avec votre mot de passe.' };
        }
        if (msg.startsWith('PROVIDER_MISMATCH')) {
          const other = msg.includes('facebook') ? 'Facebook' : 'Google';
          return { success: false, error: `Ce compte est déjà lié à ${other}. Connectez-vous avec ${other}.` };
        }
        return { success: false, error: msg || 'Connexion OAuth impossible' };
      }

      const dbUser = row as unknown as DbUser & { oauth_provider?: string | null; password_hash?: string | null };
      const user: User = {
        id: dbUser.id,
        email: dbUser.email,
        firstName: dbUser.first_name,
        lastName: dbUser.last_name,
        phone: dbUser.phone,
        role: dbUser.role as UserRole,
        isActive: dbUser.is_active,
        isCompany: dbUser.is_company,
        companyName: dbUser.company_name,
        companyAddress: dbUser.company_address,
        siren: dbUser.siren,
        vatNumber: dbUser.vat_number,
        avatarUrl: dbUser.avatar_url,
        companyLogoUrl: dbUser.company_logo_url,
        mustChangePassword: dbUser.must_change_password,
        oauthProvider: (dbUser.oauth_provider as OAuthProvider | null) ?? provider,
        hasPassword: !!dbUser.password_hash,
        createdAt: dbUser.created_at,
        updatedAt: dbUser.updated_at,
      };

      this.currentUser = user;
      localStorage.setItem('depanpro_user', JSON.stringify(user));
      this.notifyListeners();
      return { success: true, user };
    } catch (e: any) {
      return { success: false, error: e?.message || 'Connexion OAuth impossible' };
    }
  }

  async loginWithOAuthToken(): Promise<AuthResponse> {
    return { success: false, error: 'Mode Supabase : utilisez startOAuth() (redirection).' };
  }

  async logout(): Promise<void> {
    // 0. Supabase Auth session (OAuth) — best effort
    try { await supabase.auth.signOut(); } catch { /* ignore */ }

    // 1. Clear user data
    this.currentUser = null;

    // 2. Clear ONLY authentication data (NOT cache/preferences)
    const itemsToRemove = [
      'depanpro_user',
      'depanpro_token',
      'depanpro_refresh_token',
      // ❌ DO NOT REMOVE:
      // 'depanpro_preferences'  ← Keep for next session
      // 'depanpro_cache'        ← Keep for next session
    ];

    itemsToRemove.forEach(item => {
      localStorage.removeItem(item);
    });

    // 3. Clear sessionStorage (session-specific only)
    sessionStorage.clear();

    // 4. Stop session manager
    sessionManager.stopSession();

    // 5. Notify listeners
    this.notifyListeners();

    // NOTE: Cache and preferences are NOT cleared to improve UX
    // on next login (faster load, preserved settings)
  }

  getCurrentUser(): User | null {
    if (this.currentUser) return this.currentUser;
    
    const stored = localStorage.getItem('depanpro_user');
    if (stored) {
      try {
        this.currentUser = JSON.parse(stored);
        return this.currentUser;
      } catch {
        localStorage.removeItem('depanpro_user');
      }
    }
    return null;
  }

  isAuthenticated(): boolean {
    return !!this.getCurrentUser();
  }

  subscribe(callback: (user: User | null) => void): () => void {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  /**
   * Re-fetch the current user from the DB (source of truth) and refresh the
   * in-memory + localStorage session. Fixes stale cached data (avatar, name…)
   * after an admin/manager edited the account on another device.
   */
  async refreshCurrentUser(): Promise<User | null> {
    const current = this.getCurrentUser();
    if (!current?.id) return current;

    try {
      const { data, error } = await supabase
        .from('users')
        .select('id, email, first_name, last_name, phone, role, is_active, is_company, company_name, company_address, siren, vat_number, avatar_url, company_logo_url, must_change_password, last_login_at, last_seen_at, created_at, updated_at, photo_quality_ok, photo_quality_checked_at, photo_quality_issues')
        .eq('id', current.id)
        .maybeSingle();

      if (error) throw error;
      if (!data) return current;

      const user = this.mapDbUserToUser(data as unknown as DbUser, current);
      if (!user.isActive && user.role !== 'client') {
        await this.logout();
        return null;
      }
      this.currentUser = user;
      localStorage.setItem('depanpro_user', JSON.stringify(user));
      this.notifyListeners();
      return user;
    } catch (error) {
      console.warn('[auth] refreshCurrentUser failed:', error);
      return current;
    }
  }

  /** Map a `users` row to the domain `User`, preserving auth-only fields from `fallback`. */
  private mapDbUserToUser(dbUser: DbUser, fallback?: User | null): User {
    const ext = dbUser as DbUser & {
      oauth_provider?: string | null;
      photo_quality_ok?: boolean | null;
      photo_quality_checked_at?: string | null;
      photo_quality_issues?: string[] | null;
    };
    return {
      id: dbUser.id,
      email: dbUser.email,
      firstName: dbUser.first_name,
      lastName: dbUser.last_name,
      phone: dbUser.phone,
      role: dbUser.role as UserRole,
      isActive: dbUser.is_active,
      isCompany: dbUser.is_company,
      companyName: dbUser.company_name,
      companyAddress: dbUser.company_address,
      siren: dbUser.siren,
      vatNumber: dbUser.vat_number,
      avatarUrl: dbUser.avatar_url,
      companyLogoUrl: dbUser.company_logo_url,
      mustChangePassword: dbUser.must_change_password,
      photoQualityOk: ext.photo_quality_ok ?? null,
      photoQualityCheckedAt: ext.photo_quality_checked_at ?? null,
      photoQualityIssues: ext.photo_quality_issues ?? null,
      oauthProvider: (ext.oauth_provider as OAuthProvider | null) ?? fallback?.oauthProvider ?? null,
      hasPassword: dbUser.password_hash !== undefined ? !!dbUser.password_hash : fallback?.hasPassword,
      createdAt: dbUser.created_at,
      updatedAt: dbUser.updated_at,
    };
  }


  async recordActivity(): Promise<void> {
    const current = this.getCurrentUser();
    if (!current?.id) return;
    try {
      await supabase.functions.invoke('record-user-activity', {
        body: { userId: current.id, kind: 'activity' },
      });
    } catch (activityError) {
      console.error('record-user-activity activity failed:', activityError);
    }
  }

  /**
   * Change the current user's password
   */

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    const { data, error } = await supabase.functions.invoke('auth-password', {
      body: { action: 'change', currentPassword, newPassword },
    });
    if (error) throw error;
    if (data?.error) throw new Error(data.error);
  }

  /**
   * Resend verification email to user
   */
  async resendVerificationEmail(email: string): Promise<void> {
    const { data, error } = await supabase.functions.invoke('auth-account', {
      body: { action: 'resend-verification', email: email.toLowerCase() },
    });
    if (error) throw error;
    if (data?.error) throw new Error(data.error);
  }

  /**
   * Verify user email with token
   */
  async verifyEmail(token: string): Promise<void> {
    const { data, error } = await supabase.functions.invoke('auth-account', {
      body: { action: 'verify-email', token },
    });
    if (error) throw error;
    if (data?.error) throw new Error(data.error);
  }

  /**
   * Reset password with token
   */
  async resetPassword(token: string, newPassword: string): Promise<{ success: boolean }> {
    try {
      const { data, error } = await supabase.functions.invoke('reset-password', {
        body: { token, newPassword },
      });
      if (error) {
        const response = (error as { context?: Response }).context;
        if (response) {
          try {
            const body = await response.json() as { error?: string };
            if (body?.error) throw new Error(body.error);
          } catch { /* ignore */ }
        }
        return { success: false };
      }
      if (data?.error) return { success: false };
      return { success: true };
    } catch (error) {
      console.error('Error resetting password:', error);
      return { success: false };
    }
  }

  private notifyListeners() {
    this.listeners.forEach(callback => callback(this.currentUser));
  }
}

export const authService = new AuthService();
