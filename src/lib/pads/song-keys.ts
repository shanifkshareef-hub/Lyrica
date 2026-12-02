import { useMemo } from 'react';
import { readStored, useStored, writeStored } from '../storage';
import { SOUNDS } from './engine';

// "Song keys" on the Pads page: each song's pad key and sound, saved on this
// device, to jump to (or step through with ←/→) during a service or gig.

export interface SongKey {
  name: string;
  /** 0 = C … 11 = B. */
  key: number;
  sound: string;
}

const STORAGE_KEY = 'lyrica:pad-songs';

function isSongKey(value: unknown): value is SongKey {
  const v = value as SongKey | null;
  return (
    typeof v?.name === 'string' &&
    Number.isInteger(v.key) &&
    v.key >= 0 &&
    v.key <= 11 &&
    SOUNDS.some((sound) => sound.id === v.sound)
  );
}

function parse(raw: string | null): SongKey[] {
  try {
    const list: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(list) ? list.filter(isSongKey) : [];
  } catch {
    return [];
  }
}

export function useSongKeys(): SongKey[] {
  const raw = useStored(STORAGE_KEY);
  return useMemo(() => parse(raw), [raw]);
}

export function addSongKey(song: SongKey) {
  writeStored(STORAGE_KEY, JSON.stringify([...parse(readStored(STORAGE_KEY)), song]));
}

export function removeSongKey(index: number) {
  writeStored(STORAGE_KEY, JSON.stringify(parse(readStored(STORAGE_KEY)).filter((_, i) => i !== index)));
}
