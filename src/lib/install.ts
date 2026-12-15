import { useSyncExternalStore } from 'react';

/**
 * Tracks whether the app can be installed to the home screen.
 * Chrome on Android fires `beforeinstallprompt` once it decides the app is
 * installable; we keep that event so an "Install app" button can show it later.
 */

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export interface InstallState {
  /** The browser offered an install prompt we can show. */
  canPrompt: boolean;
  /** Running as an installed app (home screen, full screen). */
  installed: boolean;
}

let deferred: BeforeInstallPromptEvent | null = null;
const standalone = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);

let state: InstallState = { canPrompt: false, installed: standalone() };
const listeners = new Set<() => void>();
const update = (patch: Partial<InstallState>) => { state = { ...state, ...patch }; listeners.forEach((l) => l()); };

/** Call once at start-up, before React renders, so the early event is not missed. */
export function initInstall() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as BeforeInstallPromptEvent;
    update({ canPrompt: true });
  });
  window.addEventListener('appinstalled', () => { deferred = null; update({ canPrompt: false, installed: true }); });
  window.matchMedia?.('(display-mode: standalone)').addEventListener?.('change', () => update({ installed: standalone() }));
}

/** Shows the browser's install dialog. Returns true if the user accepted. */
export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false;
  const ev = deferred;
  deferred = null;
  update({ canPrompt: false });
  await ev.prompt();
  const { outcome } = await ev.userChoice;
  return outcome === 'accepted';
}

/** Registers the offline service worker in production builds. */
export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const base = import.meta.env.BASE_URL;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${base}sw.js`, { scope: base }).catch(() => { /* offline support is optional */ });
  });
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const snapshot = () => state;
export const useInstall = () => useSyncExternalStore(subscribe, snapshot, snapshot);
