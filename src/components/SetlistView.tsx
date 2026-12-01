'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import type { SongSummary } from '../data/songs';
import { matcher, searchIndex } from '../lib/search';
import {
  createSetlist,
  deleteSetlist,
  displayName,
  readSetlistLink,
  setlistHref,
  setlistSongHref,
  updateSetlist,
  useSetlists,
  type SetlistLink,
} from '../lib/setlists';

const songCount = (n: number) => `${n} ${n === 1 ? 'song' : 'songs'}`;
const noSubscription = () => () => {};

/**
 * One setlist. Your own setlists (saved on this device) can be renamed, reordered
 * and added to; a setlist opened from someone else's link can be played and saved.
 */
export default function SetlistView({ catalog }: { catalog: SongSummary[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const setlists = useSetlists();
  const canShare = useSyncExternalStore(noSubscription, () => 'share' in navigator, () => false);
  const [status, setStatus] = useState('');
  const [query, setQuery] = useState('');

  const bySlug = useMemo(() => new Map(catalog.map((song) => [song.slug, song])), [catalog]);
  const link = readSetlistLink(params);
  const saved = link?.id ? setlists.find((setlist) => setlist.id === link.id) : undefined;
  const source = saved ?? link;
  // Songs no longer on the site are left out (and dropped from your setlist on its next change).
  const songs = (source?.songs ?? []).flatMap((slug) => bySlug.get(slug) ?? []);
  const missing = (source?.songs.length ?? 0) - songs.length;
  const current: SetlistLink | null = source && { id: saved?.id, name: source.name, songs: songs.map((s) => s.slug) };

  // Keep the address in step with your edits, so Back and reload show the latest version.
  useEffect(() => {
    if (saved) window.history.replaceState(null, '', setlistHref(saved));
  }, [saved]);

  const addable = useMemo(() => {
    const matches = matcher(query);
    return catalog.filter((song) => matches(searchIndex(song.title, '')));
  }, [catalog, query]);

  if (!current) {
    return (
      <p className="empty">
        This setlist link is incomplete. <Link href="/setlists">See your setlists</Link>.
      </p>
    );
  }

  const name = displayName(current);
  const slugs = current.songs;
  const setSongs = (updated: string[]) => saved && updateSetlist(saved.id, { songs: updated });
  // The link to share has no id, so it opens as "shared with you" on other devices.
  const shareUrl = () => new URL(setlistHref({ name, songs: slugs }), window.location.origin).href;

  function move(from: number, to: number) {
    const reordered = [...slugs];
    const [slug] = reordered.splice(from, 1);
    reordered.splice(to, 0, slug);
    setSongs(reordered);
  }

  async function share() {
    try {
      await navigator.share({ title: name, text: `Setlist: ${name}`, url: shareUrl() });
    } catch {
      // Closed without sharing.
    }
  }

  async function copyLink() {
    const url = shareUrl();
    try {
      await navigator.clipboard.writeText(url);
      setStatus('Link copied. Anyone who opens it sees this setlist and can save it.');
    } catch {
      window.prompt('Copy this link:', url);
    }
  }

  function remove() {
    if (saved && window.confirm(`Delete the setlist "${name}"?`)) {
      deleteSetlist(saved.id);
      router.push('/setlists');
    }
  }

  return (
    <>
      <header className="setlist-header">
        {saved ? (
          <input
            className="setlist-name-input"
            value={saved.name}
            onChange={(e) => updateSetlist(saved.id, { name: e.target.value })}
            placeholder="Setlist name"
            aria-label="Setlist name"
            maxLength={60}
          />
        ) : (
          <h1>{name}</h1>
        )}
        <p className="setlist-meta">
          {songCount(songs.length)}
          {!saved && ' · shared with you'}
        </p>
      </header>

      <div className="setlist-actions">
        {songs.length > 0 && (
          <Link className="button button-primary" href={setlistSongHref(current, 0)}>
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
              <path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none" />
            </svg>
            Start
          </Link>
        )}
        {songs.length > 0 && canShare && (
          <button type="button" className="button" onClick={share}>
            Share…
          </button>
        )}
        {songs.length > 0 && (
          <button type="button" className="button" onClick={copyLink}>
            Copy link
          </button>
        )}
        {saved ? (
          <button type="button" className="button button-danger" onClick={remove}>
            Delete
          </button>
        ) : (
          <button
            type="button"
            className="button"
            onClick={() => router.replace(setlistHref(createSetlist(current.name, current.songs)))}
          >
            Save to my setlists
          </button>
        )}
      </div>
      {status && (
        <p className="setlist-note" role="status">
          {status}
        </p>
      )}
      {missing > 0 && (
        <p className="setlist-note">
          {songCount(missing)} in this setlist {missing === 1 ? 'is' : 'are'} no longer on this site.
        </p>
      )}

      {songs.length > 0 ? (
        <ol className="setlist-songs">
          {songs.map((song, i) => (
            <li key={`${song.slug}-${i}`} className="setlist-song">
              <span className="setlist-song-number">{i + 1}</span>
              <Link className="setlist-song-link" href={setlistSongHref(current, i)}>
                <span className="setlist-song-title">{song.title}</span>
                <span className="setlist-song-language">{song.language}</span>
              </Link>
              {saved && (
                <span className="setlist-song-tools">
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Move ${song.title} up`}
                    title="Move up"
                    disabled={i === 0}
                    onClick={() => move(i, i - 1)}
                  >
                    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                      <path d="M12 19V5M6 11l6-6 6 6" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Move ${song.title} down`}
                    title="Move down"
                    disabled={i === songs.length - 1}
                    onClick={() => move(i, i + 1)}
                  >
                    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                      <path d="M12 5v14M6 13l6 6 6-6" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Remove ${song.title}`}
                    title="Remove"
                    onClick={() => setSongs(current.songs.filter((_, j) => j !== i))}
                  >
                    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                      <path d="M6 6l12 12M18 6L6 18" />
                    </svg>
                  </button>
                </span>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <p className="empty">{saved ? 'No songs yet. Add some below.' : 'This setlist has no songs.'}</p>
      )}

      {saved && (
        <section className="setlist-add" aria-labelledby="add-songs-heading">
          <h2 id="add-songs-heading">Add songs</h2>
          <input
            className="text-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search song titles…"
            aria-label="Search songs to add"
            autoComplete="off"
          />
          <ul className="add-results">
            {addable.map((song) => {
              const added = current.songs.includes(song.slug);
              return (
                <li key={song.slug} className="add-result">
                  <span className="add-result-text">
                    <span className="setlist-song-title">{song.title}</span>
                    <span className="setlist-song-language">{song.language}</span>
                  </span>
                  <button
                    type="button"
                    className="button"
                    disabled={added}
                    aria-label={added ? `${song.title} is in the setlist` : `Add ${song.title}`}
                    onClick={() => setSongs([...current.songs, song.slug])}
                  >
                    {added ? '✓ Added' : '+ Add'}
                  </button>
                </li>
              );
            })}
            {addable.length === 0 && <li className="add-result setlist-song-language">No songs found.</li>}
          </ul>
        </section>
      )}
    </>
  );
}
