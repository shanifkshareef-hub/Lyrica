'use client';

import { useEffect, useState } from 'react';
import { MAX_SCALE, MIN_SCALE, SCALE_KEY, SCALE_STEP, clampScale } from '../lib/lyrics-scale';

/** Buttons to make the lyrics bigger or smaller. The size is remembered for every song. */
export default function LyricsZoom() {
  const [scale, setScale] = useState(1);

  // The script in <head> (see layout.tsx) has already applied any saved size; show it on the buttons.
  useEffect(() => {
    setScale(clampScale(Number(document.documentElement.style.getPropertyValue('--lyrics-scale')) || 1));
  }, []);

  function zoomTo(value: number) {
    const next = clampScale(value);
    document.documentElement.style.setProperty('--lyrics-scale', String(next));
    try {
      localStorage.setItem(SCALE_KEY, String(next));
    } catch {}
    setScale(next);
  }

  return (
    <div className="zoom" role="group" aria-label="Lyrics text size">
      <button
        type="button"
        aria-label="Zoom out"
        title="Zoom out"
        disabled={scale <= MIN_SCALE}
        onClick={() => zoomTo(scale - SCALE_STEP)}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4M8 11h6" />
        </svg>
      </button>
      <button type="button" className="zoom-level" title="Reset text size" onClick={() => zoomTo(1)}>
        {Math.round(scale * 100)}%
      </button>
      <button
        type="button"
        aria-label="Zoom in"
        title="Zoom in"
        disabled={scale >= MAX_SCALE}
        onClick={() => zoomTo(scale + SCALE_STEP)}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4M8 11h6M11 8v6" />
        </svg>
      </button>
    </div>
  );
}
