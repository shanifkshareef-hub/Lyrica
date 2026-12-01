'use client';

import { useEffect } from 'react';
import { addRecent } from '../lib/song-lists';

/** Adds the song being viewed to "Recently viewed" on the home page. */
export default function TrackRecent({ slug }: { slug: string }) {
  useEffect(() => addRecent(slug), [slug]);
  return null;
}
