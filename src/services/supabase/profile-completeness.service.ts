import { supabase } from '@/integrations/supabase/client';
import type { IncompleteTechnicianProfile } from '@/lib/technicianProfileCompleteness';
import type {
  QualificationProfileCompleteness,
  TechnicianProfileCompletenessResult,
} from '@/services/interfaces/users.interface';

interface BatchRow {
  user_id: string;
  application_id: string | null;
  application_status: string | null;
  missing_fields: string[] | null;
  missing_required_fields: string[] | null;
  is_complete: boolean | null;
  photo_quality_ok: boolean | null;
}

interface QualificationRow {
  user_id: string;
  application_id: string | null;
  application_status: string | null;
  missing_profile_fields: string[] | null;
  missing_required_for_validation: string[] | null;
  ready_for_validation: boolean | null;
  photo_quality_ok: boolean | null;
}

interface IncompleteRow {
  user_id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  avatar_url: string | null;
  missing_fields: string[] | null;
}

export async function fetchTechnicianProfileCompletenessBatch(
  userIds: string[],
): Promise<Map<string, TechnicianProfileCompletenessResult>> {
  if (userIds.length === 0) return new Map();
  const { data, error } = await (supabase as any).rpc('technician_profile_completeness_batch', {
    p_user_ids: userIds,
  });
  if (error) throw error;
  const rows = (data ?? []) as BatchRow[];
  return new Map(rows.map((row) => [row.user_id, {
    userId: row.user_id,
    applicationId: row.application_id ?? null,
    applicationStatus: row.application_status ?? null,
    missingFields: row.missing_fields ?? [],
    missingRequiredFields: row.missing_required_fields ?? [],
    isComplete: Boolean(row.is_complete),
    photoQualityOk: Boolean(row.photo_quality_ok),
  }]));
}

export async function fetchIncompleteTechnicianProfiles(): Promise<IncompleteTechnicianProfile[]> {
  const { data, error } = await (supabase as any).rpc('incomplete_technician_profiles', {});
  if (error) throw error;
  const rows = (data ?? []) as IncompleteRow[];
  return rows.map((row) => ({
    id: row.user_id,
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email ?? '',
    avatarUrl: row.avatar_url,
    missingFields: row.missing_fields ?? [],
  }));
}

export async function fetchQualificationProfileCompleteness(
  userIds?: string[],
): Promise<Map<string, QualificationProfileCompleteness>> {
  const { data, error } = await (supabase as any).rpc('technician_qualification_profile_completeness', {
    p_user_ids: userIds ?? null,
  });
  if (error) throw error;
  const rows = (data ?? []) as QualificationRow[];
  return new Map(rows.map((row) => [row.user_id, {
    userId: row.user_id,
    applicationId: row.application_id ?? null,
    applicationStatus: row.application_status ?? null,
    missingProfileFields: row.missing_profile_fields ?? [],
    missingRequiredForValidation: row.missing_required_for_validation ?? [],
    readyForValidation: Boolean(row.ready_for_validation),
    photoQualityOk: Boolean(row.photo_quality_ok),
  }]));
}
