import { registerSW } from 'virtual:pwa-register';
import { showToast } from './toast';

const RELOAD_STORAGE_KEY = 'pwa_last_reloaded_version';
const KNOWN_VERSION_KEY = 'pwa_known_server_version';

let swRegistration: ServiceWorkerRegistration | undefined;
let updateSWFn: ((reloadPage?: boolean) => Promise<void>) | undefined;
let initialVersion: string | null = null;
let initialized = false;
let isReloading = false;
let lastCheckAt = 0;

function readStoredKnownVersion(): string | null {
  try {
    return window.localStorage.getItem(KNOWN_VERSION_KEY);
  } catch {
    return null;
  }
}

function writeStoredKnownVersion(version: string): void {
  try {
    window.localStorage.setItem(KNOWN_VERSION_KEY, version);
  } catch {
    // ignore storage errors
  }
}

async function clearStaleCaches(): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  try {
    const keys = await window.caches.keys();
    await Promise.all(keys.map((key) => window.caches.delete(key)));
  } catch {
    // ignore cache cleanup errors
  }
}

function triggerReloadForVersion(targetVersion?: string): void {
  if (typeof window === 'undefined' || isReloading) return;

  if (targetVersion) {
    writeStoredKnownVersion(targetVersion);
    try {
      const alreadyReloaded = window.sessionStorage.getItem(RELOAD_STORAGE_KEY);
      if (alreadyReloaded === targetVersion) {
        return;
      }
      window.sessionStorage.setItem(RELOAD_STORAGE_KEY, targetVersion);
    } catch {
      // ignore sessionStorage restrictions
    }
  }

  isReloading = true;
  showToast('Updating app to latest version...', '🔄');

  setTimeout(async () => {
    await clearStaleCaches();
    try {
      if (updateSWFn) {
        await updateSWFn(true);
      }
    } catch {
      // fallback to standard reload below
    }
    window.location.reload();
  }, 450);
}

async function fetchServerVersion(): Promise<string | null> {
  if (typeof window === 'undefined' || !navigator.onLine) return null;
  try {
    const res = await fetch(`/api/app-version?_t=${Date.now()}`, {
      cache: 'no-store',
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        Pragma: 'no-cache'
      }
    });
    if (!res.ok) return null;
    const data = await res.json();
    return typeof data?.version === 'string' && data.version ? data.version : null;
  } catch {
    return null;
  }
}

async function evaluateServerVersion(latestVersion: string | null): Promise<boolean> {
  if (!latestVersion) return false;
  const storedKnown = readStoredKnownVersion();

  if (!initialVersion) {
    initialVersion = latestVersion;
    if (storedKnown && storedKnown !== latestVersion) {
      triggerReloadForVersion(latestVersion);
      return true;
    }
    writeStoredKnownVersion(latestVersion);
    return false;
  }

  if (latestVersion !== initialVersion) {
    triggerReloadForVersion(latestVersion);
    return true;
  }

  writeStoredKnownVersion(latestVersion);
  return false;
}

export async function checkForAppUpdate(options?: { manual?: boolean }): Promise<'updated' | 'up-to-date' | 'offline'> {
  const manual = Boolean(options?.manual);
  if (typeof window === 'undefined') return 'up-to-date';
  if (!navigator.onLine) {
    if (manual) showToast('Offline — will auto-update when back online', '📡');
    return 'offline';
  }

  const now = Date.now();
  if (!manual && now - lastCheckAt < 5000) {
    return 'up-to-date';
  }
  lastCheckAt = now;

  try {
    if (swRegistration) {
      await swRegistration.update();
      if (swRegistration.waiting) {
        swRegistration.waiting.postMessage({ type: 'SKIP_WAITING' });
        triggerReloadForVersion();
        return 'updated';
      }
    }
  } catch {
    // ignore transient SW update error
  }

  const latestVersion = await fetchServerVersion();
  const didTriggerUpdate = await evaluateServerVersion(latestVersion);
  if (didTriggerUpdate) {
    return 'updated';
  }

  if (manual) {
    showToast('App is up to date!', '✅');
  }
  return 'up-to-date';
}

export function initAutoPwaUpdates(): void {
  if (typeof window === 'undefined' || initialized) return;
  initialized = true;

  // Establish baseline server version on initial boot & catch cold-start PWA version drift
  void fetchServerVersion().then((v) => {
    void evaluateServerVersion(v);
  });

  if ('serviceWorker' in navigator) {
    const hadControllerAtBoot = Boolean(navigator.serviceWorker.controller);

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadControllerAtBoot || isReloading) return;
      isReloading = true;
      void clearStaleCaches().finally(() => {
        window.location.reload();
      });
    });

    updateSWFn = registerSW({
      immediate: true,
      onNeedRefresh() {
        if (updateSWFn) {
          void updateSWFn(true);
        }
        triggerReloadForVersion();
      },
      onRegisteredSW(_swUrl, registration) {
        swRegistration = registration;
        if (registration) {
          if (registration.waiting) {
            registration.waiting.postMessage({ type: 'SKIP_WAITING' });
            triggerReloadForVersion();
          }
          registration.addEventListener('updatefound', () => {
            const installing = registration.installing;
            if (!installing) return;
            installing.addEventListener('statechange', () => {
              if (installing.state === 'installed' && navigator.serviceWorker.controller) {
                installing.postMessage({ type: 'SKIP_WAITING' });
                triggerReloadForVersion();
              }
            });
          });
          void registration.update().catch(() => {});
        }
      },
      onOfflineReady() {
        // App shell cached for offline availability
      }
    });
  }

  const handleResume = () => {
    if (document.visibilityState === 'visible') {
      void checkForAppUpdate();
    }
  };

  document.addEventListener('visibilitychange', handleResume);
  window.addEventListener('focus', handleResume);
  window.addEventListener('pageshow', (e) => {
    // Critical for iOS Safari standalone Home Screen apps restored from BFCache
    if (e.persisted || document.visibilityState === 'visible') {
      void checkForAppUpdate();
    }
  });
  window.addEventListener('online', () => {
    void checkForAppUpdate();
  });

  // Periodic background check while open (every 60s)
  window.setInterval(() => {
    if (document.visibilityState === 'visible' && navigator.onLine) {
      void checkForAppUpdate();
    }
  }, 60_000);
}
