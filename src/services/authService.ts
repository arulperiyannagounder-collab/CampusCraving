import { StudentRecord } from '../types/campus';
import { isSupabaseConfigured, supabase } from './supabaseClient';
import { normalizeStudentId } from './orderEngine';

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000')
  .replace(/\/+$/, '')
  .replace(/\/api$/, '');

export const AUTH_ERRORS = {
  DUPLICATE: 'Email or Student ID already exists',
  NOT_FOUND: 'Student not found — please sign up first',
  EMPTY_FIELDS: 'Please fill in all required fields',
  INVALID_EMAIL: 'Invalid email format',
  PASSWORD_MISMATCH: 'Passwords do not match',
  INVALID_CREDENTIALS: 'Invalid login credentials',
  GENERIC: 'Something went wrong. Please try again.',
} as const;

export interface BackendUserRow {
  id?: string | number;
  full_name: string;
  email: string;
  student_id: string;
  phone?: string;
  college_name?: string;
  role?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmailFormat(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

/**
 * Optional domain restriction controlled via VITE_ALLOWED_EMAIL_DOMAINS
 * (comma-separated, e.g. "domain.com,college.edu").
 * When unset, any valid email format is accepted.
 */
export function isAllowedCollegeDomain(email: string): boolean {
  const raw = import.meta.env.VITE_ALLOWED_EMAIL_DOMAINS as string | undefined;
  if (!raw || !raw.trim()) return true;
  const allowed = raw
    .split(',')
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean);
  if (allowed.length === 0) return true;
  const domain = email.trim().toLowerCase().split('@')[1] || '';
  return allowed.includes(domain);
}

export function mapBackendUserToStudent(
  row: BackendUserRow,
  existing?: StudentRecord
): StudentRecord {
  return {
    id: row.id ? String(row.id) : existing?.id,
    studentId: normalizeStudentId(row.student_id),
    name: row.full_name,
    email: row.email,
    phone: row.phone || existing?.phone || '',
    college: row.college_name || existing?.college || '',
    department: existing?.department || '',
    year: existing?.year || '',
    hostelBlock: existing?.hostelBlock || '',
    roomNumber: existing?.roomNumber || '',
    status: 'ACTIVE',
    foodPreference: existing?.foodPreference,
  };
}

/**
 * Temporary development/testing Student ID lookup against GET /api/users/:studentId.
 * Do NOT treat Student ID lookup alone as secure authentication in production.
 */
export async function lookupStudentByIdBackend(
  studentId: string
): Promise<{ found: boolean; student?: BackendUserRow; networkError?: boolean }> {
  try {
    const cleanId = encodeURIComponent(normalizeStudentId(studentId));
    const res = await fetch(`${API_BASE}/api/users/${cleanId}`);
    if (res.status === 404) {
      return { found: false };
    }
    if (!res.ok) {
      return { found: false, networkError: true };
    }
    const data = (await res.json()) as BackendUserRow;
    return { found: true, student: data };
  } catch {
    return { found: false, networkError: true };
  }
}

export async function createStudentInBackend(payload: {
  full_name: string;
  email: string;
  student_id: string;
  phone: string;
  college_name?: string;
  role?: 'student' | 'delivery';
}): Promise<{ ok: boolean; duplicate?: boolean; data?: BackendUserRow; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      const rawError = body?.error || body?.message;
      const msg = String(rawError || '').toLowerCase();
      if (
        res.status === 409 ||
        msg.includes('duplicate') ||
        msg.includes('unique') ||
        msg.includes('already exists')
      ) {
        return { ok: false, duplicate: true, error: rawError || AUTH_ERRORS.DUPLICATE };
      }
      return { ok: false, error: rawError || `Request failed with status ${res.status}` };
    }
    return { ok: true, data: body as BackendUserRow };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : AUTH_ERRORS.GENERIC,
    };
  }
}

/**
 * Production Supabase Auth: signUp with email & password + student_id metadata
 */
export async function signUpWithSupabase(params: {
  email: string;
  password: string;
  fullName: string;
  studentId: string;
}) {
  if (!isSupabaseConfigured || !supabase) {
    return { configured: false as const };
  }
  const { data, error } = await supabase.auth.signUp({
    email: params.email.trim(),
    password: params.password,
    options: {
      data: {
        full_name: params.fullName.trim(),
        student_id: normalizeStudentId(params.studentId),
      },
    },
  });
  return { configured: true as const, data, error };
}

/**
 * Production Supabase Auth: signInWithPassword
 */
export async function signInWithSupabase(email: string, password: string) {
  if (!isSupabaseConfigured || !supabase) {
    return { configured: false as const };
  }
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  return { configured: true as const, data, error };
}

export async function lookupStudentByEmailBackend(
  email: string
): Promise<{ found: boolean; student?: BackendUserRow; networkError?: boolean }> {
  try {
    const cleanEmail = encodeURIComponent(email.trim().toLowerCase());
    const res = await fetch(`${API_BASE}/api/users/by-email/${cleanEmail}`);
    if (res.status === 404) {
      return { found: false };
    }
    if (!res.ok) {
      return { found: false, networkError: true };
    }
    const data = (await res.json()) as BackendUserRow;
    return { found: true, student: data };
  } catch {
    return { found: false, networkError: true };
  }
}

/**
 * Production Supabase Auth: Google OAuth sign-in
 */
export async function signInWithGoogleOAuth(): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      error: 'Supabase Auth is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
    };
  }
  const redirectTo = `${window.location.origin}/auth/callback`;
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      queryParams: {
        access_type: 'offline',
        prompt: 'select_account',
      },
    },
  });
  if (error) {
    return { ok: false, error: error.message || AUTH_ERRORS.GENERIC };
  }
  return { ok: true };
}

export async function linkStudentMetadataInSupabase(studentId: string, fullName: string) {
  if (!isSupabaseConfigured || !supabase) return;
  await supabase.auth.updateUser({
    data: {
      student_id: normalizeStudentId(studentId),
      full_name: fullName.trim(),
    },
  });
}

export async function signOutSupabase() {
  if (isSupabaseConfigured && supabase) {
    await supabase.auth.signOut();
  }
}
