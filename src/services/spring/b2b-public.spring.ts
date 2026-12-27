import { springHttp } from './http-client';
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
  B2bActivityType,
  B2bManagedSitesCount,
} from '@/services/interfaces/b2b.interface';

export class SpringB2bPublicService implements IB2bPublicService {
  submitContact(input: B2bContactSubmission): Promise<{ reference: string }> {
    return springHttp.post<{ reference: string }>('/public/b2b-contact', input);
  }

  submitDemo(input: B2bDemoSubmission): Promise<{
    reference: string;
    schedulingRequired: boolean;
    calendlyUrl: string | null;
    status?: string;
    scheduledAt?: string | null;
    scheduledTimezone?: string | null;
    calendarUrl?: string | null;
  }> {
    return springHttp.post('/public/b2b-demo', input);
  }

  getDemoConfig(): Promise<B2bDemoConfig> {
    return springHttp.get<B2bDemoConfig>('/public/b2b-demo-config');
  }

  getDemoAvailability(): Promise<B2bDemoAvailability> {
    return springHttp.get<B2bDemoAvailability>('/public/b2b-demo-availability');
  }

  getDemoStatus(reference: string): Promise<B2bDemoStatus> {
    return springHttp.get<B2bDemoStatus>('/public/b2b-demo-status', { reference });
  }

  submitQualification(input: B2bQualificationSubmission): Promise<B2bQualificationSubmitResult> {
    return springHttp.post('/public/b2b-qualification', input);
  }

  resendQualificationCode(input: { reference: string }): Promise<{ sent: boolean; resendAvailableAt: string }> {
    return springHttp.post('/public/b2b-qualification/resend-code', input);
  }

  verifyQualificationCode(input: { reference: string; code: string }): Promise<{
    verified: boolean;
    emailSent: boolean;
    resendAvailableAt: string;
  }> {
    return springHttp.post('/public/b2b-qualification/verify-code', input);
  }

  resendQualificationEmail(input: { reference: string }): Promise<{ sent: boolean; resendAvailableAt: string }> {
    return springHttp.post('/public/b2b-qualification/resend-email', input);
  }

  verifyQualificationLink(input: { token: string }): Promise<{
    verified: boolean;
    reference: string;
    profileToken: string;
  }> {
    return springHttp.post('/public/b2b-qualification/verify-link', input);
  }

  getQualificationStatus(input: { reference: string; token?: string }): Promise<B2bQualificationStatusData> {
    const params: Record<string, string> = { reference: input.reference };
    if (input.token) params.token = input.token;
    return springHttp.get('/public/b2b-qualification/status', params);
  }

  completeQualificationProfile(input: {
    profileToken: string;
    activityType: B2bActivityType;
    managedSitesCount: B2bManagedSitesCount;
  }): Promise<{ status: 'pending_review' }> {
    return springHttp.post('/public/b2b-qualification/profile', input);
  }

  updateQualificationProfile(input: {
    profileToken: string;
    activityType: B2bActivityType;
    managedSitesCount: B2bManagedSitesCount;
  }): Promise<{ status: 'pending_review' }> {
    return springHttp.patch('/public/b2b-qualification/profile', input);
  }
}

export const springB2bPublicService = new SpringB2bPublicService();
