import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getAppBaseUrl } from "./app-url.ts";

export const CODE_TTL_MINUTES = 10;
export const VERIFY_TOKEN_TTL_HOURS = 24;
export const PROFILE_TOKEN_TTL_HOURS = 72;
export const REQUEST_EXPIRY_DAYS = 7;
export const RESEND_COOLDOWN_SECONDS = 60;
export const MAX_CODE_ATTEMPTS = 5;
export const MAX_CODE_RESENDS = 5;
export const MAX_EMAIL_RESENDS = 5;
export const MAX_REQUESTS_PER_EMAIL_24H = 3;
export const MAX_REQUESTS_PER_IP_24H = 10;

export const OPEN_STATUSES = [
  "code_sent",
  "code_verified",
  "email_verified",
  "pending_review",
] as const;

export const EXPIRABLE_STATUSES = [
  "code_sent",
  "code_verified",
  "email_verified",
] as const;

export const ACTIVITY_TYPE_LABELS: Record<string, string> = {
  insurance: "Assurance",
  condominium_manager: "Syndic de copropriété",
  concierge_services: "Conciergerie",
  property_manager: "Gestionnaire immobilier",
  other: "Autre",
};

export const MANAGED_SITES_LABELS: Record<string, string> = {
  "1": "1 site",
  "2_at_10": "2 à 10",
  "11_at_50": "11 à 50",
  "50_and_more": "50 et plus",
};

export function clean(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function normalizeEmail(value: unknown): string {
  return clean(value).toLowerCase();
}

export function digitsOnly(value: unknown): string {
  return clean(value).replace(/\D/g, "");
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function isValidPhone(phone: string): boolean {
  return digitsOnly(phone).length >= 10;
}

export function generateOtp(): string {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return (buf[0] % 1_000_000).toString().padStart(6, "0");
}

export function generateToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

const FALLBACK_SECRET = "depanpro-b2b-qualification";

async function qualificationSecret(): Promise<Uint8Array> {
  const raw = Deno.env.get("B2B_QUALIFICATION_SECRET")
    || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")
    || FALLBACK_SECRET;
  return new TextEncoder().encode(raw);
}

/** HMAC-SHA256 hex digest used for OTPs and opaque tokens (never store values in clear). */
export async function hashSecret(value: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    await qualificationSecret(),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return toHex(new Uint8Array(sig));
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function addSeconds(seconds: number): string {
  return new Date(Date.now() + seconds * 1000).toISOString();
}

export function addMinutes(minutes: number): string {
  return new Date(Date.now() + minutes * 60 * 1000).toISOString();
}

export function addHours(hours: number): string {
  return new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
}

export function isPast(value: string | null | undefined): boolean {
  if (!value) return false;
  const time = new Date(value).getTime();
  return !Number.isNaN(time) && time <= Date.now();
}

export function getClientIp(req: Request): string | null {
  const headers = req.headers;
  const raw = headers.get("cf-connecting-ip")
    || headers.get("x-real-ip")
    || headers.get("x-forwarded-for");
  if (!raw) return null;
  const first = raw.split(",")[0]?.trim();
  return first || null;
}

export function buildQualificationLink(token: string): string {
  return `${getAppBaseUrl()}/b2b/devenir-client/verifier?token=${encodeURIComponent(token)}`;
}

export interface QualificationRow {
  id: string;
  reference: string;
  first_name: string;
  last_name: string;
  full_name: string;
  siret: string;
  company_name: string | null;
  company_city: string | null;
  company_postal_code: string | null;
  phone: string;
  email: string;
  activity_type: string | null;
  managed_sites_count: string | null;
  consent: boolean;
  status: string;
  code_hash: string | null;
  code_expires_at: string | null;
  code_attempts: number;
  code_resend_count: number;
  code_resend_available_at: string | null;
  code_verified_at: string | null;
  verify_token_hash: string | null;
  verify_token_expires_at: string | null;
  verified_at: string | null;
  profile_token_hash: string | null;
  profile_token_expires_at: string | null;
  profile_completed_at: string | null;
  email_status: string | null;
  email_sent_at: string | null;
  email_error: string | null;
  email_resend_count: number;
  email_resend_available_at: string | null;
  ip_address: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Lazy expiry: abandoned requests become `expired` after 7 days (Q13).
 * Returns the row with the updated status when it just expired.
 */
export async function expireIfStale(
  supabase: SupabaseClient,
  row: QualificationRow,
): Promise<QualificationRow> {
  if (!(EXPIRABLE_STATUSES as readonly string[]).includes(row.status)) return row;
  const referenceTime = row.updated_at || row.created_at;
  const ageMs = Date.now() - new Date(referenceTime).getTime();
  if (Number.isNaN(ageMs) || ageMs < REQUEST_EXPIRY_DAYS * 24 * 60 * 60 * 1000) return row;
  await supabase
    .from("b2b_qualification_requests")
    .update({ status: "expired" })
    .eq("id", row.id)
    .in("status", EXPIRABLE_STATUSES as unknown as string[]);
  return { ...row, status: "expired" };
}

export function mapPublicStatus(row: QualificationRow) {
  return {
    reference: row.reference,
    status: row.status,
    companyName: row.company_name,
    companyCity: row.company_city,
    siret: row.siret,
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    phone: row.phone,
    activityType: row.activity_type,
    managedSitesCount: row.managed_sites_count,
    resendAvailableAt: row.email_resend_available_at,
    rejectionReason: row.rejection_reason,
  };
}

export function mapAdminRow(row: QualificationRow) {
  return {
    id: row.id,
    reference: row.reference,
    firstName: row.first_name,
    lastName: row.last_name,
    fullName: row.full_name,
    siret: row.siret,
    companyName: row.company_name,
    companyCity: row.company_city,
    companyPostalCode: row.company_postal_code,
    phone: row.phone,
    email: row.email,
    activityType: row.activity_type,
    managedSitesCount: row.managed_sites_count,
    status: row.status,
    verifiedAt: row.verified_at,
    codeVerifiedAt: row.code_verified_at,
    profileCompletedAt: row.profile_completed_at,
    reviewedBy: row.reviewed_by,
    reviewedAt: row.reviewed_at,
    rejectionReason: row.rejection_reason,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    resendAvailableAt: row.email_resend_available_at,
    rejectionReason: row.rejection_reason,
  };
}

/** Normalise les erreurs Supabase (objets plats PostgrestError) pour les logs et réponses API. */
export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object") {
    const err = error as { message?: string; code?: string; details?: string; hint?: string };
    const parts = [err.message, err.details, err.code ? `[${err.code}]` : ""].filter(Boolean);
    if (parts.length > 0) return parts.join(" ");
    try {
      return JSON.stringify(error);
    } catch {
      return "Erreur interne";
    }
  }
  return typeof error === "string" && error ? error : "Erreur interne";
}
