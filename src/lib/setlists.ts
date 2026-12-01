import { useMemo } from 'react';
import { readStored, useStored, writeStored } from './storage';

// Setlists: songs in order for an event. Your own setlists are saved on this
// device. Any setlist can also be shared as a link that holds its name and songs,
// e.g. /setlist?name=Onam%202026&songs=lailakame,ore-nila

export interface Setlist {
  id: string;
  name: string;
  /** Song slugs, in the order they'll be sung. */
  songs: string[];
}

/** A setlist as it appears in a page address. `id` is only there for setlists saved on this device. */
export interface SetlistLink {
  id?: string;
  name: string;
  songs: string[];
}

const KEY = 'lyrica:setlists';

function isSetlist(value: unknown): value is Setlist {
  const v = value as Setlist | null;
  return (
    typeof v?.id === 'string' &&
    typeof v.name === 'string' &&
    Array.isArray(v.songs) &&
    v.songs.every((slug) => typeof slug === 'string')
  );
}

function parse(raw: string | null): Setlist[] {
  try {
    const list: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(list) ? list.filter(isSetlist) : [];
  } catch {
    return [];
  }
}

const saveAll = (setlists: Setlist[]) => writeStored(KEY, JSON.stringify(setlists));

/** Your setlists, newest first. */
export function useSetlists(): Setlist[] {
  const raw = useStored(KEY);
  return useMemo(() => parse(raw), [raw]);
}

export function createSetlist(name: string, songs: string[] = []): Setlist {
  const setlist = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, songs };
  saveAll([setlist, ...parse(readStored(KEY))]);
  return setlist;
}

export function updateSetlist(id: string, changes: Partial<Pick<Setlist, 'name' | 'songs'>>) {
  saveAll(parse(readStored(KEY)).map((setlist) => (setlist.id === id ? { ...setlist, ...changes } : setlist)));
}

export function deleteSetlist(id: string) {
  saveAll(parse(readStored(KEY)).filter((setlist) => setlist.id !== id));
}

/** Shown when a setlist has no name. */
export const displayName = (setlist: { name: string }) => setlist.name.trim() || 'Setlist';

function query({ id, name, songs }: SetlistLink) {
  const idPart = id ? `id=${encodeURIComponent(id)}&` : '';
  return `${idPart}name=${encodeURIComponent(name)}&songs=${songs.join(',')}`;
}

/** The setlist's page. Leave out the id for a link to share with others. */
export function setlistHref(setlist: SetlistLink) {
  return `/setlist?${query(setlist)}`;
}

/** A song's lyrics page, opened as song number `position` (counting from 0) of the setlist. */
export function setlistSongHref(setlist: SetlistLink, position: number) {
  return `/lyrics/${setlist.songs[position]}?${query(setlist)}&at=${position}`;
}

/** Reads a setlist from a page address, or returns null when the address has none. */
export function readSetlistLink(params: {
  get(name: string): string | null;
}): (SetlistLink & { at: number | null }) | null {
  const songs = params.get('songs');
  if (songs === null) return null;
  const at = Number(params.get('at') ?? NaN);
  return {
    id: params.get('id') ?? undefined,
    name: params.get('name') ?? '',
    songs: songs.split(',').filter(Boolean),
    at: Number.isInteger(at) ? at : null,
  };
}
