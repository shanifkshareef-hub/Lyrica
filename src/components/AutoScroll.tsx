'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { useStored, writeStored } from '../lib/storage';

const SPEED_KEY = 'lyrica:scroll-speed';
const KEEP_ON_KEY = 'lyrica:keep-screen-on';
const MIN_SPEED = 1;
const MAX_SPEED = 10;
const DEFAULT_SPEED = 2;
/** Pixels per second for each speed step, at 100% text size. Speed 2 is about one line every 3 seconds. */
const PIXELS_PER_STEP = 5;

const noSubscription = () => () => {};

/** Bar under the lyrics: scroll the lyrics automatically, and keep the screen from turning off. */
export default function AutoScroll() {
  const [playing, setPlaying] = useState(false);
  const saved = Number(useStored(SPEED_KEY));
  const speed = saved >= MIN_SPEED && saved <= MAX_SPEED ? saved : DEFAULT_SPEED;
  const keepOn = useStored(KEEP_ON_KEY) === 'on';
  // Phones and browsers without the Screen Wake Lock API don't get the "Screen on" button.
  const canKeepOn = useSyncExternalStore(noSubscription, () => 'wakeLock' in navigator, () => false);

  // Scroll a little on every frame while playing.
  useEffect(() => {
    if (!playing) return;
    const root = document.documentElement;
    // The page uses smooth scrolling for the language chips; here each step must be instant.
    const previousBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';

    let frame = 0;
    let last = performance.now();
    let pending = 0; // fractions of a pixel carried over to the next frame
    const step = (now: number) => {
      const seconds = Math.min(now - last, 100) / 1000; // don't jump after the tab was in the background
      last = now;
      const scale = Number(root.style.getPropertyValue('--lyrics-scale')) || 1;
      pending += speed * PIXELS_PER_STEP * scale * seconds;
      const pixels = Math.floor(pending);
      if (pixels > 0) {
        pending -= pixels;
        window.scrollBy(0, pixels);
      }
      if (window.scrollY + window.innerHeight >= root.scrollHeight - 1) {
        setPlaying(false); // reached the end
        return;
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(frame);
      root.style.scrollBehavior = previousBehavior;
    };
  }, [playing, speed]);

  // Keep the screen on while scrolling, or always when "Screen on" is chosen.
  const wantScreenOn = keepOn || playing;
  useEffect(() => {
    if (!wantScreenOn || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let stopped = false;
    const request = async () => {
      if (document.visibilityState !== 'visible' || (lock && !lock.released)) return;
      try {
        const granted = await navigator.wakeLock.request('screen');
        if (stopped) granted.release();
        else lock = granted;
      } catch {
        // Not allowed right now, e.g. in battery saver mode.
      }
    };
    // The browser releases the lock when you switch apps, so ask again on return.
    const onVisibilityChange = () => void request();
    void request();
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      stopped = true;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      void lock?.release();
    };
  }, [wantScreenOn]);

  function togglePlaying() {
    const root = document.documentElement;
    // Pressing play at the end of the lyrics starts again from the top.
    if (!playing && window.scrollY + window.innerHeight >= root.scrollHeight - 1) window.scrollTo({ top: 0 });
    setPlaying(!playing);
  }

  const setSpeed = (value: number) => writeStored(SPEED_KEY, String(value));

  return (
    <div className="player-dock">
      <div className="player" role="group" aria-label="Auto-scroll">
        <button type="button" className="player-play" aria-pressed={playing} onClick={togglePlaying}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            {playing ? <path d="M8 5v14M16 5v14" /> : <path d="M7 4.5v15l12-7.5z" />}
          </svg>
          {playing ? 'Pause' : 'Auto-scroll'}
        </button>

        <span className="player-divider" aria-hidden="true" />

        <button
          type="button"
          className="player-step"
          aria-label="Scroll slower"
          title="Slower"
          disabled={speed <= MIN_SPEED}
          onClick={() => setSpeed(speed - 1)}
        >
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M6 12h12" />
          </svg>
        </button>
        <span className="player-speed" aria-live="polite">
          <span className="player-speed-word">Speed </span>
          {speed}
        </span>
        <button
          type="button"
          className="player-step"
          aria-label="Scroll faster"
          title="Faster"
          disabled={speed >= MAX_SPEED}
          onClick={() => setSpeed(speed + 1)}
        >
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M6 12h12M12 6v12" />
          </svg>
        </button>

        {canKeepOn && (
          <>
            <span className="player-divider" aria-hidden="true" />
            <button
              type="button"
              aria-pressed={keepOn}
              aria-label="Keep screen on"
              title="Keep the screen on while reading lyrics"
              onClick={() => writeStored(KEEP_ON_KEY, keepOn ? null : 'on')}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4" />
              </svg>
              <span className="player-screen-label">Screen on</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
