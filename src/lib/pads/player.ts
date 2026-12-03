import { useSyncExternalStore } from 'react';
import { CHORDS, OCTAVES, PadEngine, SOUNDS, isMinor, preloadSample, type ChordShape, type SoundPreset } from './engine';

// The one pad player for the whole site. The Pads page and the floating button
// both drive it, and because it lives outside any page, a pad keeps playing while
// you move between pages. Settings are saved on the device; what's playing isn't.

export interface PadSettings {
  sound: string;
  chord: string;
  octave: number;
  /** Seconds to fade between pads, and to fade out. */
  crossfade: number;
  brightness: number;
  space: number;
  volume: number;
  /** The key played last, for "Play" on the floating button. */
  lastKey: number;
}

export interface PadState extends PadSettings {
  /** The key playing now (0 = C … 11 = B), or null when silent. */
  key: number | null;
}

/** Slider ranges, shared by the UI and the check of saved settings. */
export const LIMITS = {
  crossfade: { min: 0.5, max: 10, step: 0.5 },
  brightness: { min: 0.3, max: 2, step: 0.05 },
  space: { min: 0, max: 1, step: 0.01 },
  volume: { min: 0, max: 1, step: 0.01 },
} as const;

const DEFAULTS: PadState = {
  sound: 'warm',
  chord: 'r5',
  octave: 0,
  crossfade: 3,
  brightness: 1,
  space: 0.6,
  volume: 0.7,
  lastKey: 0,
  key: null,
};

const STORAGE_KEY = 'lyrica:pads';

function inRange(value: unknown, { min, max }: { min: number; max: number }, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

function load(): PadState {
  let saved: Partial<PadSettings> = {};
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') ?? {};
  } catch {
    // Storage blocked or unreadable: use the defaults.
  }
  return {
    sound: SOUNDS.some((s) => s.id === saved.sound) ? saved.sound! : DEFAULTS.sound,
    chord: CHORDS.some((c) => c.id === saved.chord) ? saved.chord! : DEFAULTS.chord,
    octave: OCTAVES.some((o) => o.id === saved.octave) ? saved.octave! : DEFAULTS.octave,
    crossfade: inRange(saved.crossfade, LIMITS.crossfade, DEFAULTS.crossfade),
    brightness: inRange(saved.brightness, LIMITS.brightness, DEFAULTS.brightness),
    space: inRange(saved.space, LIMITS.space, DEFAULTS.space),
    volume: inRange(saved.volume, LIMITS.volume, DEFAULTS.volume),
    lastKey: Math.round(inRange(saved.lastKey, { min: 0, max: 11 }, DEFAULTS.lastKey)),
    key: null,
  };
}

let state = DEFAULTS;
let loaded = false;
let engine: PadEngine | null = null;
const listeners = new Set<() => void>();

function current(): PadState {
  if (!loaded) {
    loaded = true;
    state = load();
  }
  return state;
}

function update(changes: Partial<PadState>) {
  state = { ...current(), ...changes };
  const { key: _playing, ...settings } = state;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {}
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const soundOf = (s: PadSettings): SoundPreset => SOUNDS.find((x) => x.id === s.sound) ?? SOUNDS[0];
export const chordOf = (s: PadSettings): ChordShape => CHORDS.find((x) => x.id === s.chord) ?? CHORDS[0];

/** A recorded sound plays the chord it was recorded with, so chord shapes don't apply. */
export const playsOwnChord = (sound: SoundPreset): boolean => Boolean(sound.sample) && sound.layers.length === 0;

const MAJOR = CHORDS.find((c) => c.id === 'maj')!;
const MINOR = CHORDS.find((c) => c.id === 'min')!;

/** The chord shapes a sound offers: all of them, or for a recording, Major and Minor if it has a minor version (else none). */
export function chordChoices(sound: SoundPreset): ChordShape[] {
  if (!playsOwnChord(sound)) return CHORDS;
  return sound.sample?.minorUrl ? [MAJOR, MINOR] : [];
}

/** The chord shape you hear: a recording with a minor version plays Minor for any minor chord, else Major. Null when there's no choice. */
export function heardChord(s: PadSettings): ChordShape | null {
  const sound = soundOf(s);
  const chord = chordOf(s);
  if (!playsOwnChord(sound)) return chord;
  if (!sound.sample?.minorUrl) return null;
  return isMinor(chord.intervals) ? MINOR : MAJOR;
}

/**
 * Recorded sounds start downloading when picked, to be ready by the time a key is tapped.
 * The minor version too, so switching between major and minor is instant, and both work offline.
 */
function preload(sound: string) {
  const sample = SOUNDS.find((s) => s.id === sound)?.sample;
  for (const url of [sample?.url, sample?.minorUrl]) if (url) void preloadSample(url).catch(() => {});
}

function start(key: number) {
  const s = current();
  engine ??= new PadEngine({ volume: s.volume, space: s.space });
  engine.play({ key, octave: s.octave, intervals: chordOf(s).intervals, sound: soundOf(s), brightness: s.brightness }, s.crossfade);
  update({ key, lastKey: key });
}

/** Plays the current key again with new settings (crossfading), if something is playing. */
function replay() {
  const key = current().key;
  if (key !== null) start(key);
}

/** Everything the UI can do. Call these from taps and key presses: browsers only start sound then. */
export const pads = {
  /** Starts a key, crossfading from the one playing. */
  play: start,
  /** A tap on a key: plays it, or fades it out if it's the one playing. */
  hit(key: number) {
    if (current().key === key) pads.stop();
    else start(key);
  },
  /** Fades out whatever is playing. */
  stop() {
    engine?.stop(current().crossfade);
    update({ key: null });
  },
  /** Plays the last key, or fades out if something is playing. */
  toggle() {
    const s = current();
    if (s.key === null) start(s.lastKey);
    else pads.stop();
  },
  /** Jumps to a song's key and sound in one crossfade. */
  cue(key: number, sound: string) {
    update({ sound });
    start(key);
  },
  setSound(sound: string) {
    preload(sound);
    update({ sound });
    replay();
  },
  setChord(chord: string) {
    const before = heardChord(current());
    update({ chord });
    // Only restart the pad if it sounds different (a recording only has major and minor).
    if (heardChord(current()) !== before) replay();
  },
  setOctave(octave: number) {
    update({ octave });
    replay();
  },
  setCrossfade(crossfade: number) {
    update({ crossfade });
  },
  setBrightness(brightness: number) {
    update({ brightness });
    engine?.setBrightness(brightness);
  },
  setSpace(space: number) {
    update({ space });
    engine?.setSpace(space);
  },
  setVolume(volume: number) {
    update({ volume });
    engine?.setVolume(volume);
  },
  /** Starts downloading the chosen sound if it's a recording. */
  preload: () => preload(current().sound),
  /** The finished sound, for drawing its waveform. Null until the first pad plays. */
  analyser: () => engine?.analyser ?? null,
};

/** The player's state; re-renders when it changes. Defaults while the page is built and loading. */
export function usePads(): PadState {
  return useSyncExternalStore(subscribe, current, () => DEFAULTS);
}
