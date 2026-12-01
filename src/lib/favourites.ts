import { useMemo } from 'react';
import { readStored, useStored, writeStored } from './storage';

// Favourite songs, saved on this device as a list of song slugs.

const KEY = 'lyrica:favourites';

function parse(raw: string | null): string[] {
  try {
    const list: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(list) ? list.filter((slug): slug is string => typeof slug === 'string') : [];
  } catch {
    return [];
  }
}

export function useFavourites(): string[] {
  const raw = useStored(KEY);
  return useMemo(() => parse(raw), [raw]);
}

export function toggleFavourite(slug: string) {
  const list = parse(readStored(KEY));
  const updated = list.includes(slug) ? list.filter((s) => s !== slug) : [slug, ...list];
  writeStored(KEY, JSON.stringify(updated));
}
