import { useMemo } from 'react';
import { readStored, useStored, writeStored } from './storage';

// Favourites and recently viewed songs, saved on this device as lists of song slugs.

const FAVOURITES_KEY = 'lyrica:favourites';
const RECENT_KEY = 'lyrica:recent';
const MAX_RECENT = 6;

function parse(raw: string | null): string[] {
  try {
    const list: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(list) ? list.filter((slug): slug is string => typeof slug === 'string') : [];
  } catch {
    return [];
  }
}

function useList(key: string): string[] {
  const raw = useStored(key);
  return useMemo(() => parse(raw), [raw]);
}

export const useFavourites = () => useList(FAVOURITES_KEY);

/** Most recently viewed first. */
export const useRecent = () => useList(RECENT_KEY);

export function toggleFavourite(slug: string) {
  const list = parse(readStored(FAVOURITES_KEY));
  const updated = list.includes(slug) ? list.filter((s) => s !== slug) : [slug, ...list];
  writeStored(FAVOURITES_KEY, JSON.stringify(updated));
}

export function addRecent(slug: string) {
  const list = parse(readStored(RECENT_KEY)).filter((s) => s !== slug);
  writeStored(RECENT_KEY, JSON.stringify([slug, ...list].slice(0, MAX_RECENT)));
}
