// Ambient pad synthesizer built on the Web Audio API: sound presets, one "voice"
// per chord, a convolution reverb, and crossfading between voices. It knows
// nothing about React or the page, so any UI can drive it (see player.ts).

export const NOTE_NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'] as const;

/** C3, the lowest key at the middle octave. */
const BASE_FREQUENCY = 130.8128;

/** How loud the reverb returns at 100% space. */
const REVERB_LEVEL = 1.4;

/** A group of oscillators in a sound: one wave shape at a few detunings, in some octave. */
export interface Layer {
  wave: OscillatorType;
  /** Detune of each oscillator in cents. Several spread out make the sound wide. */
  detune: number[];
  /** Octaves above (or below, when negative) the chord notes. */
  octave: number;
  gain: number;
}

/** A recorded pad, looped and shifted to whichever key is played. */
export interface Sample {
  /** Address of an audio file in public/sounds/. MP3 plays in every browser. */
  url: string;
  /**
   * The same pad as a minor chord, in the same key and about as loud. Played for chord shapes
   * with a minor third; `url` is then taken to be the major chord.
   */
  minorUrl?: string;
  /** The key it was recorded in: 0 = C … 11 = B. */
  key: number;
  /** Loudness, to match the other sounds. */
  gain: number;
}

export interface SoundPreset {
  id: string;
  name: string;
  description: string;
  /** Colour hue (0–360) that the UI uses for this sound. */
  hue: number;
  /** Low-pass filter cutoff in Hz, at 100% brightness. */
  cutoff: number;
  resonance: number;
  /** How much of the sound is sent to the reverb (0–1). */
  reverb: number;
  /** Speed in Hz of the slow filter sweep that makes the pad breathe. */
  sweepRate: number;
  /** Vibrato depth in cents. */
  vibrato?: number;
  /** Tremolo speed in Hz. */
  tremolo?: number;
  /** Amount of breathy noise. */
  noise?: number;
  /** A recording to play. It keeps its own chord (or its minor version), so chord shapes only change the `layers`. */
  sample?: Sample;
  layers: Layer[];
}

export const SOUNDS: SoundPreset[] = [
  {
    id: 'warm',
    name: 'Warm',
    description: 'Soft analog saws',
    hue: 28,
    cutoff: 1000,
    resonance: 0.7,
    reverb: 0.55,
    sweepRate: 0.12,
    layers: [{ wave: 'sawtooth', detune: [-9, 0, 9], octave: 0, gain: 1 }],
  },
  {
    id: 'shimmer',
    name: 'Shimmer',
    description: 'Bright octaves, big hall',
    hue: 190,
    cutoff: 5200,
    resonance: 0.4,
    reverb: 1,
    sweepRate: 0.07,
    layers: [
      { wave: 'triangle', detune: [-5, 5], octave: 0, gain: 0.7 },
      { wave: 'sine', detune: [0], octave: 1, gain: 0.55 },
      { wave: 'sine', detune: [-4, 4], octave: 2, gain: 0.28 },
    ],
  },
  {
    id: 'strings',
    name: 'Strings',
    description: 'Slow ensemble swell',
    hue: 345,
    cutoff: 2300,
    resonance: 1.1,
    reverb: 0.7,
    sweepRate: 0.2,
    vibrato: 7,
    layers: [
      { wave: 'sawtooth', detune: [-14, -5, 5, 14], octave: 0, gain: 0.9 },
      { wave: 'sawtooth', detune: [0], octave: -1, gain: 0.25 },
    ],
  },
  {
    id: 'air',
    name: 'Air',
    description: 'Breathy choir-like wash',
    hue: 265,
    cutoff: 1700,
    resonance: 2,
    reverb: 0.9,
    sweepRate: 0.1,
    noise: 0.05,
    layers: [
      { wave: 'triangle', detune: [-7, 7], octave: 0, gain: 0.85 },
      { wave: 'sine', detune: [0], octave: 1, gain: 0.3 },
    ],
  },
  {
    id: 'drone',
    name: 'Drone',
    description: 'Dark, low and wide',
    hue: 12,
    cutoff: 480,
    resonance: 1.4,
    reverb: 0.6,
    sweepRate: 0.05,
    layers: [
      { wave: 'sawtooth', detune: [-11, 11], octave: -1, gain: 1 },
      { wave: 'sine', detune: [0], octave: -1, gain: 0.7 },
    ],
  },
  {
    id: 'glass',
    name: 'Glass',
    description: 'Sine bells, gentle tremolo',
    hue: 150,
    cutoff: 6500,
    resonance: 0.3,
    reverb: 1,
    sweepRate: 0.05,
    tremolo: 3.2,
    layers: [
      { wave: 'sine', detune: [0], octave: 1, gain: 0.8 },
      { wave: 'sine', detune: [-6, 6], octave: 2, gain: 0.35 },
      { wave: 'triangle', detune: [0], octave: 0, gain: 0.45 },
    ],
  },
  {
    id: 'ambient',
    name: 'Ambient',
    description: 'Recorded pad, major or minor',
    hue: 220,
    cutoff: 9000,
    resonance: 0.5,
    reverb: 0.35,
    sweepRate: 0.05,
    // D major 9. The minor file is the same recording with its F♯s and C♯s moved down a semitone (D minor 9).
    sample: { url: '/sounds/ambient.mp3', minorUrl: '/sounds/ambient-minor.mp3', key: 2, gain: 2.4 },
    layers: [],
  },
];

export interface ChordShape {
  id: string;
  name: string;
  /** Semitones above the key. */
  intervals: number[];
}

export const CHORDS: ChordShape[] = [
  { id: 'r5', name: 'Root + 5th', intervals: [0, 7, 12] },
  { id: 'maj', name: 'Major', intervals: [0, 4, 7, 12] },
  { id: 'min', name: 'Minor', intervals: [0, 3, 7, 12] },
  { id: 'root', name: 'Root', intervals: [0, 12] },
];

/** A chord with a minor third, which a recording plays with its minor version. */
export const isMinor = (intervals: number[]): boolean => intervals.includes(3);

export const OCTAVES = [
  { id: -1, name: 'Low' },
  { id: 0, name: 'Mid' },
  { id: 1, name: 'High' },
] as const;

/** A reverb "room": stereo noise that dies away over `seconds`, faster with a higher `decay`. */
export function createImpulse(ctx: BaseAudioContext, seconds: number, decay: number): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
  }
  return buffer;
}

function createNoise(ctx: BaseAudioContext, seconds: number): AudioBuffer {
  const length = ctx.sampleRate * seconds;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

/** Seconds of a recording's end that are faded into its start, so it loops without a jump. */
const LOOP_OVERLAP = 4;

const sampleFiles = new Map<string, Promise<ArrayBuffer>>();
const sampleLoops = new Map<string, Promise<AudioBuffer>>();

/** Starts downloading a recording, so it's ready by the time a key is tapped. Safe to call often. */
export function preloadSample(url: string): Promise<ArrayBuffer> {
  let file = sampleFiles.get(url);
  if (!file) {
    file = fetch(url).then((response) => {
      if (!response.ok) throw new Error(`Could not load ${url} (${response.status})`);
      return response.arrayBuffer();
    });
    file.catch(() => sampleFiles.delete(url)); // try again next time
    sampleFiles.set(url, file);
  }
  return file;
}

/** A recording, decoded and made into a seamless loop. Worked out once per file. */
function loadLoop(ctx: BaseAudioContext, url: string): Promise<AudioBuffer> {
  let loop = sampleLoops.get(url);
  if (!loop) {
    loop = preloadSample(url)
      .then((file) => ctx.decodeAudioData(file.slice(0)))
      .then((recording) => makeLoop(ctx, recording));
    loop.then(
      () => sampleFiles.delete(url), // the loop is kept instead
      () => sampleLoops.delete(url),
    );
    sampleLoops.set(url, loop);
  }
  return loop;
}

/** Fades the last few seconds of a recording into its start, so the end runs straight on into the start. */
function makeLoop(ctx: BaseAudioContext, recording: AudioBuffer): AudioBuffer {
  const overlap = Math.min(Math.floor(LOOP_OVERLAP * recording.sampleRate), Math.floor(recording.length / 3));
  const length = recording.length - overlap;
  const loop = ctx.createBuffer(recording.numberOfChannels, length, recording.sampleRate);
  for (let channel = 0; channel < recording.numberOfChannels; channel++) {
    const from = recording.getChannelData(channel);
    const to = loop.getChannelData(channel);
    to.set(from.subarray(0, length));
    for (let i = 0; i < overlap; i++) {
      const angle = (Math.PI / 2) * (i / overlap);
      to[i] = from[i] * Math.sin(angle) + from[length + i] * Math.cos(angle);
    }
  }
  return loop;
}

/** Where a voice sends its sound. */
export interface VoiceBus {
  dry: AudioNode;
  reverb: AudioNode;
  /** Looping noise, used by sounds with `noise`. */
  noise: AudioBuffer;
}

export interface VoiceOptions {
  /** 0 = C … 11 = B. */
  key: number;
  /** -1, 0 or 1. */
  octave: number;
  intervals: number[];
  sound: SoundPreset;
  /** Seconds to fade in. */
  fadeIn: number;
  /** Filter brightness, 1 = the sound's own cutoff. */
  brightness: number;
}

export interface Voice {
  key: number;
  sound: SoundPreset;
  setBrightness(brightness: number): void;
  /** Fades out over `fadeOut` seconds, then stops and disconnects. */
  stop(fadeOut: number): void;
}

/** Builds and starts one chord in a sound: detuned oscillators through a breathing filter. */
export function makeVoice(ctx: AudioContext, bus: VoiceBus, options: VoiceOptions): Voice {
  const { key, octave, intervals, sound, fadeIn, brightness } = options;
  const now = ctx.currentTime;
  const root = BASE_FREQUENCY * Math.pow(2, key / 12 + octave);

  const out = ctx.createGain();
  out.gain.setValueAtTime(0, now);
  out.gain.linearRampToValueAtTime(1, now + fadeIn);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = sound.cutoff * brightness;
  filter.Q.value = sound.resonance;

  // A slow sweep of the filter, so the pad breathes.
  const sweep = ctx.createOscillator();
  sweep.frequency.value = sound.sweepRate;
  const sweepDepth = ctx.createGain();
  sweepDepth.gain.value = sound.cutoff * brightness * 0.22;
  sweep.connect(sweepDepth).connect(filter.frequency);

  const sources: AudioScheduledSourceNode[] = [sweep];
  let afterFilter: AudioNode = filter;

  if (sound.tremolo) {
    const tremoloGain = ctx.createGain();
    tremoloGain.gain.value = 0.75;
    const tremolo = ctx.createOscillator();
    tremolo.frequency.value = sound.tremolo;
    const tremoloDepth = ctx.createGain();
    tremoloDepth.gain.value = 0.25;
    tremolo.connect(tremoloDepth).connect(tremoloGain.gain);
    filter.connect(tremoloGain);
    afterFilter = tremoloGain;
    sources.push(tremolo);
  }

  const send = ctx.createGain();
  send.gain.value = sound.reverb;
  afterFilter.connect(out);
  out.connect(bus.dry);
  out.connect(send).connect(bus.reverb);

  let vibratoDepth: GainNode | null = null;
  if (sound.vibrato) {
    const vibrato = ctx.createOscillator();
    vibrato.frequency.value = 4.8;
    vibratoDepth = ctx.createGain();
    vibratoDepth.gain.value = sound.vibrato;
    vibrato.connect(vibratoDepth);
    sources.push(vibrato);
  }

  // Keep chords with more notes about as loud as ones with fewer.
  const level = 0.11 / Math.sqrt(intervals.length);
  for (const interval of intervals) {
    for (const layer of sound.layers) {
      for (const detune of layer.detune) {
        const osc = ctx.createOscillator();
        osc.type = layer.wave;
        osc.frequency.value = root * Math.pow(2, interval / 12 + layer.octave);
        osc.detune.value = detune + (Math.random() * 4 - 2);
        vibratoDepth?.connect(osc.detune);
        const gain = ctx.createGain();
        gain.gain.value = ((level * layer.gain) / Math.sqrt(layer.detune.length)) * (layer.wave === 'sine' ? 1.5 : 1);
        osc.connect(gain).connect(filter);
        sources.push(osc);
      }
    }
  }

  if (sound.noise) {
    const noise = ctx.createBufferSource();
    noise.buffer = bus.noise;
    noise.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = root * 4;
    band.Q.value = 1.5;
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = sound.noise;
    noise.connect(band).connect(noiseGain).connect(out);
    sources.push(noise);
  }

  // A recording starts once it has loaded: straight away after the first time.
  let stopped = false;
  if (sound.sample) {
    const { url: majorUrl, minorUrl, key: recordedIn, gain } = sound.sample;
    const url = minorUrl && isMinor(intervals) ? minorUrl : majorUrl;
    // Shift it to the key the shorter way (at most 6 semitones, so it sounds natural), then by the octave.
    const semitones = ((key - recordedIn + 18) % 12) - 6 + 12 * octave;
    const sampleGain = ctx.createGain();
    sampleGain.gain.value = gain;
    sampleGain.connect(filter);
    loadLoop(ctx, url).then(
      (loop) => {
        if (stopped) return;
        const source = ctx.createBufferSource();
        source.buffer = loop;
        source.loop = true;
        source.playbackRate.value = Math.pow(2, semitones / 12);
        source.connect(sampleGain);
        // Start somewhere random, so changing keys doesn't always begin the same way.
        source.start(ctx.currentTime, Math.random() * loop.duration);
        sources.push(source);
      },
      () => {}, // Offline and never loaded before: this sound stays silent.
    );
  }

  for (const source of sources) source.start(now);
  // Once stopped, unhook the voice so finished voices don't pile up.
  sweep.onended = () => {
    out.disconnect();
    send.disconnect();
  };

  return {
    key,
    sound,
    setBrightness(value) {
      const at = ctx.currentTime;
      filter.frequency.setTargetAtTime(sound.cutoff * value, at, 0.15);
      sweepDepth.gain.setTargetAtTime(sound.cutoff * value * 0.22, at, 0.15);
    },
    stop(fadeOut) {
      stopped = true;
      const at = ctx.currentTime;
      out.gain.cancelScheduledValues(at);
      out.gain.setValueAtTime(out.gain.value, at);
      out.gain.linearRampToValueAtTime(0, at + fadeOut);
      for (const source of sources) {
        try {
          source.stop(at + fadeOut + 0.1);
        } catch {
          // Already stopped.
        }
      }
    },
  };
}

export interface EngineLevels {
  /** 0–1. */
  volume: number;
  /** Reverb amount, 0–1. */
  space: number;
}

/**
 * Plays one pad at a time and crossfades between them, through a shared reverb,
 * compressor and analyser (for drawing the waveform).
 */
export class PadEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private wet: GainNode | null = null;
  private bus: VoiceBus | null = null;
  private voice: Voice | null = null;
  /** The finished sound, for drawing it. Null until the first pad plays. */
  analyser: AnalyserNode | null = null;

  constructor(private levels: EngineLevels) {}

  /** Creates or wakes the audio context. Browsers only allow this during a tap or key press. */
  private wake(): { ctx: AudioContext; bus: VoiceBus } {
    if (this.ctx && this.bus) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return { ctx: this.ctx, bus: this.bus };
    }
    // On iPhones, play even when the ring/silent switch is set to silent.
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) session.type = 'playback';

    const ctx = new AudioContext();
    const master = ctx.createGain();
    master.gain.value = this.levels.volume;
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.ratio.value = 3;
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    const dry = ctx.createGain();
    const wet = ctx.createGain();
    wet.gain.value = this.levels.space * REVERB_LEVEL;
    const reverb = ctx.createConvolver();
    reverb.buffer = createImpulse(ctx, 5.5, 2.6);

    dry.connect(master);
    reverb.connect(wet).connect(master);
    master.connect(compressor).connect(analyser).connect(ctx.destination);

    this.ctx = ctx;
    this.master = master;
    this.wet = wet;
    this.analyser = analyser;
    this.bus = { dry, reverb, noise: createNoise(ctx, 2) };
    return { ctx, bus: this.bus };
  }

  get playing(): boolean {
    return this.voice !== null;
  }

  /** Starts a chord, crossfading from whatever is playing over `crossfade` seconds. */
  play(options: Omit<VoiceOptions, 'fadeIn'>, crossfade: number) {
    const { ctx, bus } = this.wake();
    this.voice?.stop(crossfade);
    this.voice = makeVoice(ctx, bus, { ...options, fadeIn: crossfade });
  }

  /** Fades the current pad out over `fadeOut` seconds. */
  stop(fadeOut: number) {
    this.voice?.stop(fadeOut);
    this.voice = null;
  }

  setVolume(volume: number) {
    this.levels.volume = volume;
    if (this.ctx && this.master) this.master.gain.setTargetAtTime(volume, this.ctx.currentTime, 0.05);
  }

  setSpace(space: number) {
    this.levels.space = space;
    if (this.ctx && this.wet) this.wet.gain.setTargetAtTime(space * REVERB_LEVEL, this.ctx.currentTime, 0.1);
  }

  setBrightness(brightness: number) {
    this.voice?.setBrightness(brightness);
  }
}
