'use client';

import { useEffect } from 'react';

/**
 * Saves the whole site for offline use (see src/service-worker.js). Skipped in
 * `npm run dev` so saved pages never hide your edits.
 */
export default function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js');
    }
  }, []);

  return null;
}
