import { supabase } from '@/integrations/supabase/client';
import { toExplicitEdgeError } from '@/lib/edgeFunctionError';
import type {
  IB2bPublicService,
  B2bContactSubmission,
  B2bDemoSubmission,
  B2bDemoConfig,
  B2bDemoAvailability,
  B2bDemoStatus,
  B2bQualificationSubmission,
  B2bQualificationSubmitResult,
  B2bQualificationStatusData,
  B2bQualificationStatus,
  B2bActivityType,
  B2bManagedSitesCount,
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

  submitQualification(input: B2bQualificationSubmission) {
    return invokeFunction<B2bQualificationSubmitResult>('submit-b2b-qualification', { ...input });
  },

  resendQualificationCode(input: { reference: string }) {
    return invokeFunction<{ sent: boolean; resendAvailableAt: string }>(
      'resend-b2b-qualification-code',
      { ...input },
    );
  },

  verifyQualificationCode(input: { reference: string; code: string }) {
    return invokeFunction<{ verified: boolean; emailSent: boolean; resendAvailableAt: string }>(
      'verify-b2b-qualification-code',
      { ...input },
    );
  },

  resendQualificationEmail(input: { reference: string }) {
    return invokeFunction<{ sent: boolean; resendAvailableAt: string }>(
      'resend-b2b-qualification-email',
      { ...input },
    );
  },

  verifyQualificationLink(input: { token: string }) {
    return invokeFunction<{ verified: boolean; reference: string; profileToken: string }>(
      'verify-b2b-qualification-link',
      { ...input },
    );
  },

  getQualificationStatus(input: { reference: string; token?: string }) {
    return invokeFunction<B2bQualificationStatusData>(
      'b2b-qualification-status',
      { reference: input.reference, token: input.token },
    );
  },

  completeQualificationProfile(input: {
    profileToken: string;
    activityType: B2bActivityType;
    managedSitesCount: B2bManagedSitesCount;
  }) {
    return invokeFunction<{ status: 'pending_review' }>(
      'complete-b2b-qualification-profile',
      { ...input },
    );
  },

  updateQualificationProfile(input: {
    profileToken: string;
    activityType: B2bActivityType;
    managedSitesCount: B2bManagedSitesCount;
  }) {
    return invokeFunction<{ status: 'pending_review' }>(
      'update-b2b-qualification-profile',
      { ...input },
    );
  },
};
