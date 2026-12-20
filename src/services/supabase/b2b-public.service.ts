import { supabase } from '@/integrations/supabase/client';
import { toExplicitEdgeError } from '@/lib/edgeFunctionError';
import type {
  IB2bPublicService,
  B2bContactSubmission,
  B2bDemoSubmission,
  B2bDemoConfig,
  B2bDemoAvailability,
  B2bDemoStatus,
} from '@/services/interfaces/b2b.interface';

async function invokeFunction<T>(name: string, body?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error) throw await toExplicitEdgeError(error);
  if (data && typeof data === 'object' && 'error' in data && (data as { error?: string }).error) {
    throw new Error((data as { error: string }).error);
  }
  return data as T;
}

export const supabaseB2bPublicService: IB2bPublicService = {
  submitContact(input: B2bContactSubmission) {
    return invokeFunction<{ reference: string }>('submit-b2b-contact', { ...input });
  },

  submitDemo(input: B2bDemoSubmission) {
    return invokeFunction<{
      reference: string;
      schedulingRequired: boolean;
      calendlyUrl: string | null;
      status?: string;
      scheduledAt?: string | null;
      scheduledTimezone?: string | null;
      calendarUrl?: string | null;
    }>('submit-b2b-demo', { ...input });
  },

  getDemoConfig() {
    return invokeFunction<B2bDemoConfig>('b2b-demo-config');
  },

  getDemoAvailability() {
    return invokeFunction<B2bDemoAvailability>('b2b-demo-availability');
  },

  getDemoStatus(reference: string) {
    return invokeFunction<B2bDemoStatus>('b2b-demo-status', { reference });
  },
};
