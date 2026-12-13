const STORAGE_KEY = 'chatted.appTextScale';
const MIN_SCALE = 80;
const MAX_SCALE = 140;

function clampScale(value: number): number {
  if (!Number.isFinite(value)) return 100;
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, Math.round(value / 5) * 5));
}

export function readAppTextScale(): number {
  if (typeof window === 'undefined') return 100;
  try {
    return clampScale(Number(window.localStorage.getItem(STORAGE_KEY) ?? 100));
  } catch {
    return 100;
  }
}

export function applyAppTextScale(value: number): number {
  const scale = clampScale(value);
  if (typeof document !== 'undefined') {
    document.documentElement.style.setProperty('--app-text-scale', String(scale / 100));
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(scale));
    } catch {
      // Keep the current-session setting if storage is unavailable.
    }
  }
  return scale;
}

export function applyStoredAppTextScale(): number {
  return applyAppTextScale(readAppTextScale());
}
