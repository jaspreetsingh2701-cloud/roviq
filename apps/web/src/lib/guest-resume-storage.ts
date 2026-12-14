const GUEST_RESUMES_KEY = 'roviq.guest.resumes';

/**
 * Read guest drafts from this browser only. This module never contacts the API.
 */
export function readGuestResumes<T>(): T[] {
  if (typeof window === 'undefined') return [];

  try {
    const stored = window.localStorage.getItem(GUEST_RESUMES_KEY);
    return stored ? (JSON.parse(stored) as T[]) : [];
  } catch {
    return [];
  }
}

/**
 * Persist guest drafts in localStorage. A storage quota/security error is
 * intentionally allowed to reach the caller so the UI can explain the failure.
 */
export function writeGuestResumes<T>(resumes: T[]): void {
  if (typeof window === 'undefined') {
    throw new Error('Local browser storage is unavailable.');
  }

  window.localStorage.setItem(GUEST_RESUMES_KEY, JSON.stringify(resumes));
}
