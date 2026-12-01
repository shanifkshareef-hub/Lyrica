'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { normalize } from '../lib/search';

export interface BrowserSong {
  slug: string;
  title: string;
  /** Title and lyrics, run through normalize(). */
  search: string;
}

export interface BrowserGroup {
  language: string;
  /** Page-anchor id for the language chips, e.g. "malayalam". */
  id: string;
  songs: BrowserSong[];
}

const songCount = (n: number) => `${n} ${n === 1 ? 'song' : 'songs'}`;

/** Search box, language chips and the song cards, grouped by language. */
export default function SongBrowser({ groups }: { groups: BrowserGroup[] }) {
  const [query, setQuery] = useState('');

  // The search is kept in the address (/?q=mazha), so pressing Back from a song brings it back.
  useEffect(() => {
    const saved = new URLSearchParams(window.location.search).get('q');
    if (saved) setQuery(saved);
  }, []);

  function search(value: string) {
    setQuery(value);
    const url = new URL(window.location.href);
    if (value) url.searchParams.set('q', value);
    else url.searchParams.delete('q');
    window.history.replaceState(null, '', url);
  }

  const needle = normalize(query);
  const visible = groups
    .map((group) => ({ ...group, songs: group.songs.filter((song) => song.search.includes(needle)) }))
    .filter((group) => group.songs.length > 0);

  return (
    <>
      <div className="search">
        <input
          type="search"
          placeholder="Search by title or lyrics…"
          aria-label="Search songs"
          autoComplete="off"
          value={query}
          onChange={(e) => search(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') search('');
          }}
        />
      </div>

      <nav className="chips" aria-label="Jump to language">
        {visible.map((group) => (
          <a key={group.id} className="chip" href={`#${group.id}`}>
            {group.language}
          </a>
        ))}
      </nav>

      {visible.map((group) => (
        <section key={group.id} className="language-section" id={group.id}>
          <h2>
            {group.language}
            <span className="count">{songCount(group.songs.length)}</span>
          </h2>
          <ul className="grid">
            {group.songs.map((song) => (
              <li key={song.slug} className="card">
                <h3>{song.title}</h3>
                <Link className="view-link" href={`/lyrics/${song.slug}`} aria-label={`View lyrics of ${song.title}`}>
                  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                    <path
                      d="M5 12h14M13 6l6 6-6 6"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {visible.length === 0 && <p className="no-results">No songs found for &quot;{query.trim()}&quot;.</p>}
    </>
  );
}
