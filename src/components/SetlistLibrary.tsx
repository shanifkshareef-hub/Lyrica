'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { createSetlist, displayName, setlistHref, useSetlists } from '../lib/setlists';
import { useIsClient } from '../lib/storage';

const songCount = (n: number) => `${n} ${n === 1 ? 'song' : 'songs'}`;

/** Your setlists, and a box to start a new one. */
export default function SetlistLibrary({ titles }: { titles: Record<string, string> }) {
  const setlists = useSetlists();
  const isClient = useIsClient();
  const router = useRouter();
  const [name, setName] = useState('');

  function create(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    router.push(setlistHref(createSetlist(name.trim())));
  }

  return (
    <>
      <form className="new-setlist" onSubmit={create}>
        <input
          className="text-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New setlist name, e.g. Onam 2026"
          aria-label="New setlist name"
          maxLength={60}
        />
        <button type="submit" className="button button-primary" disabled={!name.trim()}>
          Create
        </button>
      </form>

      {setlists.length > 0 ? (
        <ul className="setlist-list">
          {setlists.map((setlist) => {
            const known = setlist.songs.filter((slug) => slug in titles);
            return (
              <li key={setlist.id}>
                <Link className="setlist-item" href={setlistHref(setlist)}>
                  <span className="setlist-item-text">
                    <span className="setlist-item-name">{displayName(setlist)}</span>
                    <span className="setlist-item-songs">
                      {songCount(known.length)}
                      {known.length > 0 && ` · ${known.map((slug) => titles[slug]).join(', ')}`}
                    </span>
                  </span>
                  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        isClient && (
          <p className="empty">
            No setlists yet. Create one above, or open a setlist link someone shared with you and save it.
          </p>
        )
      )}
    </>
  );
}
