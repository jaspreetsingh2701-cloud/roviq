export interface AuthUser {
  id: string;
  email?: string;
}

export interface AuthSession {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  user: AuthUser;
}

interface AuthResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  user: AuthUser;
}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';
const SESSION_KEY = 'roviq.auth.session';

function getSupabaseConfig() {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new Error('Supabase is not configured. Add the public Supabase URL and anon key to the web environment.');
  }

  return { url: SUPABASE_URL.replace(/\/$/, ''), anonKey: SUPABASE_ANON_KEY };
}

function toSession(response: AuthResponse): AuthSession {
  return {
    access_token: response.access_token,
    refresh_token: response.refresh_token,
    expires_at: Math.floor(Date.now() / 1000) + response.expires_in,
    user: response.user,
  };
}

async function authRequest(path: string, body: Record<string, string>): Promise<AuthSession> {
  const config = getSupabaseConfig();
  const response = await fetch(`${config.url}/auth/v1/${path}`, {
    method: 'POST',
    headers: {
      apikey: config.anonKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const payload = (await response.json()) as AuthResponse & { msg?: string; message?: string; error_description?: string };

  if (!response.ok || !payload.access_token || !payload.user) {
    throw new Error(payload.msg ?? payload.message ?? payload.error_description ?? 'Authentication failed.');
  }

  return toSession(payload);
}

export function saveSession(session: AuthSession): void {
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function readSession(): AuthSession | null {
  const raw = window.localStorage.getItem(SESSION_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw) as AuthSession;
  } catch {
    window.localStorage.removeItem(SESSION_KEY);
    return null;
  }
}

export function clearSession(): void {
  window.localStorage.removeItem(SESSION_KEY);
}

export async function signIn(email: string, password: string): Promise<AuthSession> {
  return authRequest('token?grant_type=password', { email, password });
}

export async function signUp(email: string, password: string): Promise<AuthSession | null> {
  const config = getSupabaseConfig();
  const response = await fetch(`${config.url}/auth/v1/signup`, {
    method: 'POST',
    headers: {
      apikey: config.anonKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  });
  const payload = (await response.json()) as AuthResponse & {
    msg?: string;
    message?: string;
    error_description?: string;
  };

  if (!response.ok) {
    throw new Error(payload.msg ?? payload.message ?? payload.error_description ?? 'Account creation failed.');
  }

  // Supabase may require email confirmation before it issues an access token.
  if (!payload.access_token || !payload.user) return null;
  return toSession(payload);
}

export async function refreshSession(session: AuthSession): Promise<AuthSession> {
  const refreshed = await authRequest('token?grant_type=refresh_token', {
    refresh_token: session.refresh_token,
  });
  saveSession(refreshed);
  return refreshed;
}

export async function signOut(session: AuthSession): Promise<void> {
  const config = getSupabaseConfig();
  try {
    await fetch(`${config.url}/auth/v1/logout`, {
      method: 'POST',
      headers: {
        apikey: config.anonKey,
        Authorization: `Bearer ${session.access_token}`,
      },
    });
  } catch {
    // Local sign-out must still complete when the auth endpoint is unreachable.
  } finally {
    clearSession();
  }
}

export async function apiRequest<T>(
  path: string,
  session: AuthSession,
  init: RequestInit = {},
): Promise<T> {
  async function send(current: AuthSession) {
    return fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...init.headers,
        Authorization: `Bearer ${current.access_token}`,
      },
    });
  }

  let response = await send(session);
  if (response.status === 401) {
    const stored = readSession();
    if (stored?.refresh_token) {
      try {
        const refreshed = await refreshSession(stored);
        response = await send(refreshed);
      } catch {
        clearSession();
      }
    }
  }

  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as { message?: string | string[]; error?: string };
    const message = Array.isArray(payload.message) ? payload.message.join(' ') : payload.message;
    throw new Error(message ?? payload.error ?? 'The request could not be completed.');
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export async function uploadResumeFile(
  file: File,
  session: AuthSession,
  resumeId: string,
): Promise<{ bucket: string; path: string; name: string; mimeType: string; size: number }> {
  const config = getSupabaseConfig();
  const bucket = 'resume-files';
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-');
  const path = `${session.user.id}/${resumeId}/${safeName}`;
  const response = await fetch(
    `${config.url}/storage/v1/object/${bucket}/${path.split('/').map(encodeURIComponent).join('/')}`,
    {
      method: 'POST',
      headers: {
        apikey: config.anonKey,
        Authorization: `Bearer ${session.access_token}`,
        'Content-Type': file.type || 'application/octet-stream',
        'x-upsert': 'false',
      },
      body: file,
    },
  );

  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as { message?: string; error?: string };
    throw new Error(payload.message ?? payload.error ?? 'The original resume could not be uploaded to private storage.');
  }

  return { bucket, path, name: file.name, mimeType: file.type, size: file.size };
}

export async function deleteStoredResumeFile(
  path: string,
  session: AuthSession,
): Promise<void> {
  const config = getSupabaseConfig();
  const response = await fetch(`${config.url}/storage/v1/object/resume-files`, {
    method: 'DELETE',
    headers: {
      apikey: config.anonKey,
      Authorization: `Bearer ${session.access_token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ prefixes: [path] }),
  });

  if (!response.ok) {
    throw new Error('The original resume file could not be deleted from private storage.');
  }
}
