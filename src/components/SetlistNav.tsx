'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { displayName, readSetlistLink, setlistHref, setlistSongHref } from '../lib/setlists';

/** Swipes shorter than this, slower than this, or more up/down than sideways are ignored. */
const MIN_SWIPE = 70;
const MAX_SWIPE_MS = 800;

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

/**
 * Shown on a lyrics page opened from a setlist: where you are in the setlist and
 * what's next. Swipe left/right or press ←/→ (also sent by page-turner pedals) to move.
 */
export default function SetlistNav({ slug, titles }: { slug: string; titles: Record<string, string> }) {
  const params = useSearchParams();
  const router = useRouter();
  const link = readSetlistLink(params);
  const songs = link?.songs.filter((s) => s in titles) ?? [];
  const position = link?.at != null && songs[link.at] === slug ? link.at : songs.indexOf(slug);
  const setlist = link && { ...link, songs };
  const prev = setlist && position > 0 ? setlistSongHref(setlist, position - 1) : null;
  const next = setlist && position >= 0 && position < songs.length - 1 ? setlistSongHref(setlist, position + 1) : null;

  useEffect(() => {
    if (!prev && !next) return;
    let start: { x: number; y: number; time: number } | null = null;

    const onTouchStart = (e: TouchEvent) => {
      const touch = e.touches[0];
      start = e.touches.length === 1 ? { x: touch.clientX, y: touch.clientY, time: Date.now() } : null;
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (!start) return;
      const touch = e.changedTouches[0];
      const dx = touch.clientX - start.x;
      const dy = touch.clientY - start.y;
      const quick = Date.now() - start.time < MAX_SWIPE_MS;
      start = null;
      if (!quick || Math.abs(dx) < MIN_SWIPE || Math.abs(dy) > Math.abs(dx) / 2) return;
      const href = dx < 0 ? next : prev;
      if (href) router.push(href);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || isTyping(e.target)) return;
      const href = e.key === 'ArrowRight' ? next : e.key === 'ArrowLeft' ? prev : null;
      if (href) {
        e.preventDefault();
        router.push(href);
      }
    };

    document.addEventListener('touchstart', onTouchStart, { passive: true });
    document.addEventListener('touchend', onTouchEnd, { passive: true });
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('touchstart', onTouchStart);
      document.removeEventListener('touchend', onTouchEnd);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [prev, next, router]);

  if (!setlist || position < 0) return null;

  const step = (href: string | null, label: string, path: string) =>
    href ? (
      <Link className="setlist-step" href={href} aria-label={label} title={label}>
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <path d={path} />
        </svg>
      </Link>
    ) : (
      <span className="setlist-step" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="22" height="22">
          <path d={path} />
        </svg>
      </span>
    );

  return (
    <nav className="setlist-nav" aria-label="Setlist">
      {step(prev, `Previous song: ${titles[songs[position - 1]]}`, 'M15 5l-7 7 7 7')}
      <div className="setlist-info">
        <Link className="setlist-name" href={setlistHref(setlist)}>
          {displayName(setlist)}
        </Link>
        <span className="setlist-position">
          Song {position + 1} of {songs.length}
          {next ? ` · Next: ${titles[songs[position + 1]]}` : ' · Last song'}
        </span>
      </div>
      {step(next, `Next song: ${titles[songs[position + 1]]}`, 'M9 5l7 7-7 7')}
    </nav>
  );
}
