'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { matcher } from '../lib/search';
import { useFavourites, useRecent } from '../lib/song-lists';
import FavouriteButton from './FavouriteButton';

export interface BrowserSong {
  slug: string;
  title: string;
  language: string;
  /** Made by searchIndex(). */
  search: string;
}

export interface BrowserGroup {
  language: string;
  /** Page-anchor id for the language chips, e.g. "malayalam". */
  id: string;
  songs: BrowserSong[];
}

const songCount = (n: number) => `${n} ${n === 1 ? 'song' : 'songs'}`;

function SongCard({ song, showLanguage = false }: { song: BrowserSong; showLanguage?: boolean }) {
  return (
    <li className="card">
      <div className="card-text">
        <h3>{song.title}</h3>
        {showLanguage && <span className="card-language">{song.language}</span>}
      </div>
      <FavouriteButton slug={song.slug} title={song.title} />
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
  );
}

/** Search box, language chips, favourites, recently viewed and the song cards. */
export default function SongBrowser({ groups }: { groups: BrowserGroup[] }) {
  const [query, setQuery] = useState('');
  const favouriteSlugs = useFavourites();
  const recentSlugs = useRecent();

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

  const bySlug = useMemo(() => new Map(groups.flatMap((g) => g.songs).map((song) => [song.slug, song])), [groups]);
  const toSongs = (slugs: string[]) => slugs.flatMap((slug) => bySlug.get(slug) ?? []);
  const favourites = toSongs(favouriteSlugs).sort((a, b) => a.title.localeCompare(b.title));
  const recent = toSongs(recentSlugs);

  const searching = query.trim() !== '';
  const matches = matcher(query);
  const visible = groups
    .map((group) => ({ ...group, songs: group.songs.filter((song) => matches(song.search)) }))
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

      <nav className="chips" aria-label="Jump to section">
        {!searching && favourites.length > 0 && (
          <a className="chip" href="#favourites">
            ★ Favourites
          </a>
        )}
        {visible.map((group) => (
          <a key={group.id} className="chip" href={`#${group.id}`}>
            {group.language}
          </a>
        ))}
      </nav>

      {!searching && recent.length > 0 && (
        <section className="language-section recent" aria-labelledby="recent-heading">
          <h2 id="recent-heading">Recently viewed</h2>
          <ul className="recent-list">
            {recent.map((song) => (
              <li key={song.slug}>
                <Link className="recent-item" href={`/lyrics/${song.slug}`}>
                  <span className="recent-title">{song.title}</span>
                  <span className="recent-language">{song.language}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!searching && favourites.length > 0 && (
        <section className="language-section" id="favourites">
          <h2>
            Favourites
            <span className="count">{songCount(favourites.length)}</span>
          </h2>
          <ul className="grid">
            {favourites.map((song) => (
              <SongCard key={song.slug} song={song} showLanguage />
            ))}
          </ul>
        </section>
      )}

      {visible.map((group) => (
        <section key={group.id} className="language-section" id={group.id}>
          <h2>
            {group.language}
            <span className="count">{songCount(group.songs.length)}</span>
          </h2>
          <ul className="grid">
            {group.songs.map((song) => (
              <SongCard key={song.slug} song={song} />
            ))}
          </ul>
        </section>
      ))}

      {visible.length === 0 && <p className="no-results">No songs found for &quot;{query.trim()}&quot;.</p>}
    </>
  );
}
