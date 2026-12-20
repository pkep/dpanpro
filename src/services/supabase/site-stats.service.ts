import { supabase } from '@/integrations/supabase/client';
import type { ISiteStatsService, SiteStats } from '@/services/interfaces/site-stats.interface';
import { toExplicitEdgeError } from '@/lib/edgeFunctionError';

export class SupabaseSiteStatsService implements ISiteStatsService {
  async getSiteStats(params: { period?: string; from?: string; to?: string }): Promise<SiteStats> {
    const { data, error } = await supabase.functions.invoke('site-stats', { body: params });
    if (error) throw await toExplicitEdgeError(error);
    if (data && typeof data === 'object' && 'error' in data && (data as { error?: string }).error) {
      throw new Error((data as { error: string }).error);
    }
    return data as SiteStats;
  }
}

export const supabaseSiteStatsService = new SupabaseSiteStatsService();
