import { supabase } from '@/integrations/supabase/client';
import type {
  IB2bPublicService,
  B2bContactSubmission,
  B2bDemoSubmission,
  B2bDemoConfig,
  B2bDemoStatus,
} from '@/services/interfaces/b2b.interface';

async function invokeFunction<T>(name: string, body?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error) {
    const response = (error as { context?: Response }).context;
    if (response) {
      try {
        const parsed = await response.json() as { error?: string };
        if (parsed?.error) throw new Error(parsed.error);
      } catch (parseError) {
        if (parseError instanceof Error && parseError.message !== 'Unexpected end of JSON input') {
          throw parseError;
        }
      }
    }
    throw error;
  }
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
    return invokeFunction<{ reference: string; schedulingRequired: boolean; calendlyUrl: string | null }>(
      'submit-b2b-demo',
      { ...input },
    );
  },

  getDemoConfig() {
    return invokeFunction<B2bDemoConfig>('b2b-demo-config');
  },

  getDemoStatus(reference: string) {
    return invokeFunction<B2bDemoStatus>('b2b-demo-status', { reference });
  },
};
