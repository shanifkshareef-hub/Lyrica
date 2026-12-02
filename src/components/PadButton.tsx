'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { CSSProperties } from 'react';
import { NOTE_NAMES, SOUNDS } from '../lib/pads/engine';
import { LIMITS, pads, soundOf, usePads } from '../lib/pads/player';

const PANEL_ID = 'pad-panel';

/**
 * Floating button on every page except /pads, for controlling the pad while you
 * read lyrics: play or fade out, change key or sound, and volume. It has no
 * keyboard shortcuts of its own, so it never takes over keys on other pages.
 */
export default function PadButton() {
  const pathname = usePathname();
  const state = usePads();
  if (pathname === '/pads') return null;

  const sound = soundOf(state);
  const playing = state.key !== null;
  const hue = { '--pad-hue': sound.hue } as CSSProperties;

  return (
    <>
      <button
        type="button"
        className={playing ? 'pad-fab is-playing' : 'pad-fab'}
        style={hue}
        popoverTarget={PANEL_ID}
        aria-label={playing ? `Pads: playing ${NOTE_NAMES[state.key!]} ${sound.name}` : 'Pads'}
        title="Pads"
      >
        {playing ? (
          <span className="pad-fab-key">{NOTE_NAMES[state.key!]}</span>
        ) : (
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
            <path d="M2 12c2.5-6 4.5-6 7 0s4.5 6 7 0 3.5-4.5 6-2" />
          </svg>
        )}
      </button>

      {/* A popover above the button: closes with Esc, a tap outside, or the button again. */}
      <div id={PANEL_ID} popover="auto" className="pad-panel" style={hue} role="dialog" aria-labelledby={`${PANEL_ID}-title`}>
        <div className="pad-panel-head">
          <h2 id={`${PANEL_ID}-title`}>Pads</h2>
          <span className="pad-panel-status" role="status">
            {playing ? `${NOTE_NAMES[state.key!]} · ${sound.name}` : 'Silent'}
          </span>
        </div>

        <button type="button" className="button button-primary pad-panel-play" onClick={pads.toggle}>
          {playing ? 'Fade out' : `Play ${NOTE_NAMES[state.lastKey]}`}
        </button>

        <div className="pad-panel-keys" role="group" aria-label="Key">
          {NOTE_NAMES.map((note, i) => (
            <button key={note} type="button" aria-pressed={state.key === i} onClick={() => pads.hit(i)}>
              {note}
            </button>
          ))}
        </div>

        <div className="pad-panel-sounds" role="group" aria-label="Sound">
          {SOUNDS.map((s) => (
            <button
              key={s.id}
              type="button"
              style={{ '--sound-hue': s.hue } as CSSProperties}
              aria-pressed={s.id === state.sound}
              onClick={() => pads.setSound(s.id)}
            >
              <span className="pad-dot" />
              {s.name}
            </button>
          ))}
        </div>

        <label className="pad-field-label" htmlFor="pad-panel-volume">
          Volume <output htmlFor="pad-panel-volume">{Math.round(state.volume * 100)}%</output>
        </label>
        <input
          id="pad-panel-volume"
          className="pad-range"
          type="range"
          {...LIMITS.volume}
          value={state.volume}
          onChange={(e) => pads.setVolume(Number(e.target.value))}
        />

        <Link className="pad-panel-more" href="/pads">
          All pad controls →
        </Link>
      </div>
    </>
  );
}
