import { registerSW } from 'virtual:pwa-register';
import { usePwaUpdateStore } from '@/stores/usePwaUpdateStore';

let updateSwFn: ((reloadPage?: boolean) => Promise<void>) | null = null;
let swRegistration: ServiceWorkerRegistration | null = null;
let initialized = false;

const CHECK_INTERVAL_MS = 30 * 60 * 1000; // 30 minutes

/**
 * Registers the PWA Service Worker in prompt mode and listens for new versions
 * when returning to the app, reconnecting online, or on periodic intervals.
 */
export function initPwaUpdateListener(): () => void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    usePwaUpdateStore.getState().setSwStatus('unsupported');
    return () => {};
  }

  if (!initialized) {
    initialized = true;
    usePwaUpdateStore.getState().setSwStatus('registering');
    updateSwFn = registerSW({
      immediate: true,
      onNeedRefresh() {
        usePwaUpdateStore.getState().setSwStatus('active');
        usePwaUpdateStore.getState().setNeedRefresh(true);
      },
      onOfflineReady() {
        usePwaUpdateStore.getState().setSwStatus('active');
        usePwaUpdateStore.getState().setOfflineReady(true);
      },
      onRegisteredSW(_swUrl, registration) {
        if (registration) {
          swRegistration = registration;
          usePwaUpdateStore.getState().setSwStatus('active');
          // If an updated worker is already waiting from a previous visit
          if (registration.waiting) {
            usePwaUpdateStore.getState().setNeedRefresh(true);
          }
        } else {
          usePwaUpdateStore
            .getState()
            .setSwStatus('error', 'Service Worker belum terdaftar di peramban ini.');
        }
      },
      onRegisterError(err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Gagal mendaftarkan Service Worker di perangkat ini.';
        usePwaUpdateStore.getState().setSwStatus('error', msg);
      }
    });
  }

  const triggerSilentCheck = () => {
    if (!swRegistration || navigator.onLine === false) return;
    void swRegistration.update().catch(() => {});
  };

  const onVisibility = () => {
    if (document.visibilityState === 'visible') {
      triggerSilentCheck();
    }
  };

  window.addEventListener('online', triggerSilentCheck);
  document.addEventListener('visibilitychange', onVisibility);
  const timerId = window.setInterval(triggerSilentCheck, CHECK_INTERVAL_MS);

  return () => {
    window.removeEventListener('online', triggerSilentCheck);
    document.removeEventListener('visibilitychange', onVisibility);
    window.clearInterval(timerId);
  };
}

/**
 * Applies the waiting Service Worker update and reloads the app cleanly.
 */
export async function applyPwaUpdate(): Promise<void> {
  const store = usePwaUpdateStore.getState();
  store.setUpdating(true);
  try {
    if (updateSwFn) {
      await updateSwFn(true);
    } else if (typeof window !== 'undefined') {
      window.location.reload();
    }
  } catch {
    store.setUpdating(false);
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  }
}

/**
 * Manually checks GitHub Pages / origin for a newer Service Worker bundle.
 */
export async function checkForPwaUpdate(): Promise<{
  supported: boolean;
  updateAvailable: boolean;
}> {
  const store = usePwaUpdateStore.getState();
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return { supported: false, updateAvailable: false };
  }

  store.setChecking(true);
  try {
    const reg = swRegistration ?? (await navigator.serviceWorker.getRegistration()) ?? null;
    if (!reg) {
      return { supported: false, updateAvailable: false };
    }
    swRegistration = reg;
    store.setSwStatus('active');
    await reg.update();

    if (reg.waiting || store.needRefresh) {
      store.setNeedRefresh(true);
      return { supported: true, updateAvailable: true };
    }

    // If a new worker just started installing, wait briefly for it to reach 'installed'
    const installing = reg.installing;
    if (installing) {
      const becameWaiting = await new Promise<boolean>((resolve) => {
        const timeout = window.setTimeout(() => resolve(false), 4000);
        installing.addEventListener('statechange', () => {
          if (installing.state === 'installed' && navigator.serviceWorker.controller) {
            window.clearTimeout(timeout);
            resolve(true);
          }
        });
      });
      if (becameWaiting) {
        store.setNeedRefresh(true);
        return { supported: true, updateAvailable: true };
      }
    }

    return { supported: true, updateAvailable: false };
  } catch {
    return { supported: true, updateAvailable: false };
  } finally {
    store.setChecking(false);
  }
}

/**
 * Clears stale Service Worker registrations and Workbox caches without touching IndexedDB user data.
 */
export async function repairPwaServiceWorker(): Promise<void> {
  try {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
    }
    if (typeof window !== 'undefined' && 'caches' in window) {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((k) => window.caches.delete(k)));
    }
  } finally {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  }
}

export function dismissPwaUpdate(): void {
  usePwaUpdateStore.getState().setDismissed(true);
}
