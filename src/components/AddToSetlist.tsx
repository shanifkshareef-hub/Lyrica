'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { createSetlist, displayName, updateSetlist, useSetlists, type Setlist } from '../lib/setlists';

const POPUP_ID = 'add-to-setlist';

/** Button on a lyrics page that opens a list of your setlists, to put this song in (or take it out of) them. */
export default function AddToSetlist({ slug, title }: { slug: string; title: string }) {
  const setlists = useSetlists();
  const [name, setName] = useState('');
  const inSetlists = setlists.filter((setlist) => setlist.songs.includes(slug)).length;

  function toggle(setlist: Setlist) {
    const songs = setlist.songs.includes(slug) ? setlist.songs.filter((s) => s !== slug) : [...setlist.songs, slug];
    updateSetlist(setlist.id, { songs });
  }

  function create(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    createSetlist(name.trim(), [slug]);
    setName('');
  }

  return (
    <>
      <button
        type="button"
        className={inSetlists > 0 ? 'icon-button icon-button-large is-active' : 'icon-button icon-button-large'}
        popoverTarget={POPUP_ID}
        aria-label={inSetlists > 0 ? `Setlists (${title} is in ${inSetlists})` : `Add ${title} to a setlist`}
        title="Add to setlist"
      >
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <path d="M4 6h12M4 12h12M4 18h7M18 14v7M14.5 17.5h7" />
        </svg>
      </button>

      {/* A popover: shown in the middle of the screen, closed by Done, Esc or tapping outside. */}
      <div id={POPUP_ID} popover="auto" className="sheet" role="dialog" aria-labelledby={`${POPUP_ID}-title`}>
        <h2 id={`${POPUP_ID}-title`}>Add to setlist</h2>
        {setlists.length > 0 ? (
          <ul className="sheet-list">
            {setlists.map((setlist) => (
              <li key={setlist.id}>
                <label className="sheet-option">
                  <input type="checkbox" checked={setlist.songs.includes(slug)} onChange={() => toggle(setlist)} />
                  <span className="sheet-option-name">{displayName(setlist)}</span>
                  <span className="sheet-option-count">{setlist.songs.length}</span>
                </label>
              </li>
            ))}
          </ul>
        ) : (
          <p className="sheet-empty">No setlists yet. Name one below to start it with this song.</p>
        )}
        <form className="sheet-new" onSubmit={create}>
          <input
            className="text-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="New setlist name"
            aria-label="New setlist name"
            maxLength={60}
          />
          <button type="submit" className="button" disabled={!name.trim()}>
            Create
          </button>
        </form>
        <div className="sheet-footer">
          <Link href="/setlists">All setlists</Link>
          <button type="button" className="button button-primary" popoverTarget={POPUP_ID} popoverTargetAction="hide">
            Done
          </button>
        </div>
      </div>
    </>
  );
}
