import { springHttp } from './http-client';
import type {
  IB2bPublicService,
  B2bContactSubmission,
  B2bDemoSubmission,
  B2bDemoConfig,
  B2bDemoAvailability,
  B2bDemoStatus,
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
}

export const springB2bPublicService = new SpringB2bPublicService();
