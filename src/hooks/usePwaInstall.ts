import { useCallback, useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt: () => Promise<void>;
}

const DISMISS_KEY = 'safa-pwa-install-dismissed-v1';

// Module-level capture so we never miss the event even before components mount
let deferredPromptEvent: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPromptEvent = e as BeforeInstallPromptEvent;
    listeners.forEach((fn) => fn());
  });
  window.addEventListener('appinstalled', () => {
    deferredPromptEvent = null;
    listeners.forEach((fn) => fn());
  });
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const mq = window.matchMedia?.('(display-mode: standalone)')?.matches;
  const iosStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return Boolean(mq || iosStandalone);
}

function detectPlatformInfo() {
  if (typeof navigator === 'undefined') {
    return { isIos: false, isIosSafari: false, isAndroid: false, isInAppBrowser: false };
  }
  const ua = navigator.userAgent || '';
  const isIos = /iPad|iPhone|iPod/i.test(ua);
  const isIosSafari = isIos && /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS/i.test(ua);
  const isAndroid = /Android/i.test(ua);
  const isInAppBrowser =
    /FBAN|FBAV|Instagram|Line\/|WhatsApp|Telegram|MicroMessenger|wv\)/i.test(ua);
  return { isIos, isIosSafari, isAndroid, isInAppBrowser };
}

export function usePwaInstall() {
  const [canPromptNative, setCanPromptNative] = useState(() => Boolean(deferredPromptEvent));
  const [isInstalled, setIsInstalled] = useState(() => detectStandalone());
  const [platform] = useState(() => detectPlatformInfo());
  const [installing, setInstalling] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return window.localStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const sync = () => {
      setCanPromptNative(Boolean(deferredPromptEvent));
      setIsInstalled(detectStandalone());
    };
    listeners.add(sync);

    const onInstalled = () => {
      setIsInstalled(true);
      setCanPromptNative(false);
    };
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      listeners.delete(sync);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const promptInstall = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!deferredPromptEvent) return 'unavailable';
    setInstalling(true);
    try {
      await deferredPromptEvent.prompt();
      const choice = await deferredPromptEvent.userChoice;
      if (choice.outcome === 'accepted') {
        deferredPromptEvent = null;
        setCanPromptNative(false);
        setIsInstalled(true);
      }
      return choice.outcome;
    } finally {
      setInstalling(false);
    }
  }, []);

  const dismissBanner = useCallback(() => {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // ignore storage errors
    }
  }, []);

  return {
    canPromptNative,
    isInstalled,
    isIos: platform.isIos,
    isIosSafari: platform.isIosSafari,
    isAndroid: platform.isAndroid,
    isInAppBrowser: platform.isInAppBrowser,
    installing,
    dismissed,
    promptInstall,
    dismissBanner
  };
}
