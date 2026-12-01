import { useSyncExternalStore } from 'react';

// Settings and lists saved on this device (favourites, recently viewed, ...).
// Components that use them re-render whenever they change, in this tab or another.

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('storage', listener); // changes made in other tabs
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

export function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // storage blocked, e.g. some private browsing modes
  }
}

/** Saves a value (null removes it) and updates every component using it. */
export function writeStored(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {}
  for (const listener of listeners) listener();
}

/** A saved value. It is null while the page is built, and until the page has loaded in the browser. */
export function useStored(key: string): string | null {
  return useSyncExternalStore(subscribe, () => readStored(key), () => null);
}

const noSubscription = () => () => {};

/**
 * False while the page is built and while it loads; true once it runs in the
 * browser and saved values are known. Use it to avoid flashing "nothing saved yet".
 */
export function useIsClient(): boolean {
  return useSyncExternalStore(noSubscription, () => true, () => false);
}
