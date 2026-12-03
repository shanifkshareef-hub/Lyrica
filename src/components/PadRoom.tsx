'use client';

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { CHORDS, NOTE_NAMES, OCTAVES, SOUNDS } from '../lib/pads/engine';
import { LIMITS, chordChoices, heardChord, pads, playsOwnChord, soundOf, usePads } from '../lib/pads/player';
import { addSongKey, removeSongKey, useSongKeys } from '../lib/pads/song-keys';

/** Computer keys for C … B, laid out like a piano: white keys on A S D F G H J, black keys above. */
const KEY_LETTERS = 'awsedftgyhuj';

/** A text box or list where keys mean typing. Sliders don't count: letters do nothing there. */
const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    target.tagName === 'TEXTAREA' ||
    target.tagName === 'SELECT' ||
    (target instanceof HTMLInputElement && !['range', 'checkbox', 'radio', 'button', 'submit'].includes(target.type)));

const isSlider = (target: EventTarget | null) => target instanceof HTMLInputElement && target.type === 'range';

/** Number keys 1–9 pick the first nine sounds. */
const SOUND_KEYS = Math.min(9, SOUNDS.length);

const hueStyle = (name: string, hue: number) => ({ [name]: hue }) as CSSProperties;

/** Live waveform of the pad, drawn in the sound's colour. */
function Scope({ hue }: { hue: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const hueRef = useRef(hue);
  useEffect(() => {
    hueRef.current = hue;
  }, [hue]);

  useEffect(() => {
    const el = canvas.current;
    const draw2d = el?.getContext('2d');
    if (!el || !draw2d) return;
    let samples: Float32Array<ArrayBuffer> | null = null;
    let frame = 0;
    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const width = el.clientWidth;
      const height = el.clientHeight;
      if (el.width !== Math.round(width * dpr)) {
        el.width = Math.round(width * dpr);
        el.height = Math.round(height * dpr);
      }
      draw2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw2d.clearRect(0, 0, width, height);
      const analyser = pads.analyser();
      if (analyser) {
        samples ??= new Float32Array(analyser.fftSize);
        analyser.getFloatTimeDomainData(samples);
      }
      draw2d.lineWidth = 2;
      draw2d.strokeStyle = `hsl(${hueRef.current} 80% 55%)`;
      draw2d.shadowColor = `hsl(${hueRef.current} 90% 60%)`;
      draw2d.shadowBlur = 10;
      draw2d.beginPath();
      const count = samples?.length ?? 2;
      for (let x = 0; x <= width; x += 2) {
        const value = samples ? samples[Math.floor((x / width) * (count - 1))] : 0;
        const y = height / 2 + value * height * 1.6;
        if (x) draw2d.lineTo(x, y);
        else draw2d.moveTo(x, y);
      }
      draw2d.stroke();
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);

  return <canvas ref={canvas} className="pad-scope" aria-hidden="true" />;
}

function Slider({
  id,
  label,
  value,
  limits,
  shown,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  limits: { min: number; max: number; step: number };
  shown: string;
  onChange: (value: number) => void;
}) {
  return (
    <div className="pad-field">
      <label className="pad-field-label" htmlFor={id}>
        {label} <output htmlFor={id}>{shown}</output>
      </label>
      <input
        id={id}
        className="pad-range"
        type="range"
        {...limits}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

/** The full pad instrument: 12 keys, the sounds, chord and tone controls, and song keys. */
export default function PadRoom({ songTitles }: { songTitles: string[] }) {
  const state = usePads();
  const songs = useSongKeys();
  const [song, setSong] = useState(-1);
  const [name, setName] = useState('');
  const [newKey, setNewKey] = useState<number | null>(null);
  const [newSound, setNewSound] = useState<string | null>(null);
  const sound = soundOf(state);
  const ownChord = playsOwnChord(sound);
  const choices = chordChoices(sound);
  const heard = heardChord(state);

  // If the chosen sound is a recording, download it now rather than on the first tap.
  useEffect(() => pads.preload(), []);

  function goSong(index: number) {
    const target = songs[index];
    if (!target) return;
    setSong(index);
    pads.cue(target.key, target.sound);
  }

  function removeSong(index: number) {
    removeSongKey(index);
    if (song === index) setSong(-1);
    else if (song > index) setSong(song - 1);
  }

  function addSong(e: FormEvent) {
    e.preventDefault();
    addSongKey({
      name: name.trim() || 'Untitled song',
      key: newKey ?? state.key ?? state.lastKey,
      sound: newSound ?? state.sound,
    });
    setName('');
  }

  // Keyboard shortcuts. They only work on this page, so they never clash with
  // Lyrica's others (← → on lyrics pages opened from a setlist, Esc in search)
  // or with Space, ↑ and ↓ scrolling lyrics.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || isTyping(e.target)) return;
      const index = KEY_LETTERS.indexOf(e.key.toLowerCase());
      if (index >= 0) {
        e.preventDefault();
        pads.hit(index);
      } else if (/^[1-9]$/.test(e.key) && Number(e.key) <= SOUND_KEYS) {
        pads.setSound(SOUNDS[Number(e.key) - 1].id);
      } else if (e.key === ' ') {
        e.preventDefault();
        pads.stop();
      } else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !isSlider(e.target)) {
        // On a slider, ← → keep adjusting it.
        e.preventDefault();
        const next = e.key === 'ArrowRight' ? Math.min(songs.length - 1, song + 1) : Math.max(0, song - 1);
        goSong(next);
      }
    };
    // Space is "fade out" here, so it mustn't also press whichever button has focus.
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === ' ' && !isTyping(e.target)) e.preventDefault();
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
    };
  });

  const songName = song >= 0 && songs[song] ? ` · ${songs[song].name}` : '';

  return (
    <div className="pad-room" style={hueStyle('--pad-hue', sound.hue)}>
      <div className="pad-now-row">
        <p className="pad-now" role="status">
          {state.key === null ? (
            'Tap a key to start a pad. Tap it again to fade it out.'
          ) : (
            <>
              Playing <b>{NOTE_NAMES[state.key]}</b> · {sound.name}
              {heard ? ` · ${heard.name}` : ''}
              {songName}
            </>
          )}
        </p>
        <button
          type="button"
          className="button"
          title="Space"
          aria-keyshortcuts="Space"
          disabled={state.key === null}
          onClick={pads.stop}
        >
          Fade out
        </button>
      </div>

      <div className="pad-layout">
        <section className="pad-card" aria-label="Keys and sounds">
          <Scope hue={sound.hue} />
          <div className="pad-keys" role="group" aria-label="Keys">
            {NOTE_NAMES.map((note, i) => (
              <button
                key={note}
                type="button"
                className="pad-key"
                aria-pressed={state.key === i}
                aria-keyshortcuts={KEY_LETTERS[i].toUpperCase()}
                onClick={() => pads.hit(i)}
              >
                <span className="pad-key-note">{note}</span>
                <span className="pad-key-letter" aria-hidden="true">
                  {KEY_LETTERS[i].toUpperCase()}
                </span>
              </button>
            ))}
          </div>

          <h2 className="pad-heading">Sound</h2>
          <div className="pad-sounds" role="group" aria-label="Sound">
            {SOUNDS.map((s, i) => (
              <button
                key={s.id}
                type="button"
                className="pad-sound"
                style={hueStyle('--sound-hue', s.hue)}
                aria-pressed={s.id === state.sound}
                aria-keyshortcuts={i < SOUND_KEYS ? String(i + 1) : undefined}
                title={i < SOUND_KEYS ? `Press ${i + 1}` : undefined}
                onClick={() => pads.setSound(s.id)}
              >
                <span className="pad-dot" />
                <span>
                  <span className="pad-sound-name">{s.name}</span>
                  <span className="pad-sound-desc">{s.description}</span>
                </span>
              </button>
            ))}
          </div>
        </section>

        <div className="pad-side">
          <section className="pad-card" aria-labelledby="pad-shape-heading">
            <h2 className="pad-heading" id="pad-shape-heading">
              Shape
            </h2>
            <div className="pad-field">
              <span className="pad-field-label">Chord</span>
              <div className="pad-seg" role="group" aria-label="Chord">
                {/* A recording with no minor version shows every shape, greyed out. */}
                {(choices.length ? choices : CHORDS).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={c.id === heard?.id}
                    disabled={!choices.includes(c)}
                    onClick={() => pads.setChord(c.id)}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
              {ownChord && (
                <p className="pad-note">
                  {sound.name} is a recording, so it plays {choices.length ? 'its own chord, in major or minor' : 'the chord it was recorded with'}.
                </p>
              )}
            </div>
            <div className="pad-field">
              <span className="pad-field-label">Octave</span>
              <div className="pad-seg" role="group" aria-label="Octave">
                {OCTAVES.map((o) => (
                  <button key={o.id} type="button" aria-pressed={o.id === state.octave} onClick={() => pads.setOctave(o.id)}>
                    {o.name}
                  </button>
                ))}
              </div>
            </div>
            <Slider
              id="pad-crossfade"
              label="Crossfade"
              value={state.crossfade}
              limits={LIMITS.crossfade}
              shown={`${state.crossfade.toFixed(1)} s`}
              onChange={pads.setCrossfade}
            />
            <Slider
              id="pad-brightness"
              label="Brightness"
              value={state.brightness}
              limits={LIMITS.brightness}
              shown={`${Math.round(state.brightness * 100)}%`}
              onChange={pads.setBrightness}
            />
            <Slider
              id="pad-space"
              label="Space"
              value={state.space}
              limits={LIMITS.space}
              shown={`${Math.round(state.space * 100)}%`}
              onChange={pads.setSpace}
            />
            <Slider
              id="pad-volume"
              label="Volume"
              value={state.volume}
              limits={LIMITS.volume}
              shown={`${Math.round(state.volume * 100)}%`}
              onChange={pads.setVolume}
            />
          </section>

          <section className="pad-card" aria-labelledby="pad-songs-heading">
            <h2 className="pad-heading" id="pad-songs-heading">
              Song keys
            </h2>
            <ul className="pad-songs">
              {songs.map((s, i) => {
                const songSound = SOUNDS.find((x) => x.id === s.sound) ?? SOUNDS[0];
                return (
                  <li key={`${s.name}-${i}`} className={i === song ? 'pad-song is-current' : 'pad-song'}>
                    <button type="button" className="pad-song-go" onClick={() => goSong(i)}>
                      <span className="pad-dot" style={hueStyle('--sound-hue', songSound.hue)} />
                      <span className="pad-song-name">{s.name}</span>
                      <span className="pad-song-tag">
                        {NOTE_NAMES[s.key]} · {songSound.name}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`Remove ${s.name}`}
                      title="Remove"
                      onClick={() => removeSong(i)}
                    >
                      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                        <path d="M6 6l12 12M18 6L6 18" />
                      </svg>
                    </button>
                  </li>
                );
              })}
              {songs.length === 0 && <li className="empty">No songs yet. Add each song&apos;s key and sound below.</li>}
            </ul>
            <form className="pad-add" onSubmit={addSong}>
              <input
                className="text-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Song name"
                aria-label="Song name"
                list="pad-song-titles"
                maxLength={60}
              />
              <datalist id="pad-song-titles">
                {songTitles.map((title) => (
                  <option key={title} value={title} />
                ))}
              </datalist>
              <select
                aria-label="Key"
                value={newKey ?? state.key ?? state.lastKey}
                onChange={(e) => setNewKey(Number(e.target.value))}
              >
                {NOTE_NAMES.map((note, i) => (
                  <option key={note} value={i}>
                    {note}
                  </option>
                ))}
              </select>
              <select aria-label="Sound" value={newSound ?? state.sound} onChange={(e) => setNewSound(e.target.value)}>
                {SOUNDS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <button type="submit" className="button button-primary">
                Add
              </button>
            </form>
            <p className="pad-note">
              Tap a song to jump to its key and sound. <kbd>←</kbd> <kbd>→</kbd> step through them.
            </p>
          </section>

          <p className="pad-note pad-shortcuts">
            Keyboard, on this page: <kbd>A</kbd> <kbd>W</kbd> <kbd>S</kbd> <kbd>E</kbd> <kbd>D</kbd> <kbd>F</kbd>{' '}
            <kbd>T</kbd> <kbd>G</kbd> <kbd>Y</kbd> <kbd>H</kbd> <kbd>U</kbd> <kbd>J</kbd> play C to B · <kbd>1</kbd>–
            <kbd>{SOUND_KEYS}</kbd> sounds · <kbd>Space</kbd> fade out. The pad keeps playing when you open lyrics; use the
            floating button to control it there.
          </p>
        </div>
      </div>
    </div>
  );
}
