import type { AppState } from './types';

const STORAGE_KEY = 'dawai_saathi_state_v1';

export function loadPersistedState(): Partial<AppState> | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || typeof parsed !== 'object') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function savePersistedState(state: AppState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }
    // Never persist ephemeral object URLs for prescription photos
    const serializable: AppState = {
      ...state,
      prescriptionPhotoUrl: null,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
  } catch {
    // Ignore storage errors (e.g., private browsing or blocked storage)
  }
}

export function clearPersistedState(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
