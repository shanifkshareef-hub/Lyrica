import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import SetlistView from '../../components/SetlistView';
import { songSummaries } from '../../data/songs';

export const metadata: Metadata = { title: 'Setlist' };

// One page for every setlist: which one it shows comes from the address
// (/setlist?name=…&songs=…), read in the browser by SetlistView.
export default function SetlistPage() {
  return (
    <>
      <Link className="back" href="/setlists">
        ← All setlists
      </Link>
      <Suspense fallback={<p className="empty">Loading setlist…</p>}>
        <SetlistView catalog={songSummaries()} />
      </Suspense>
    </>
  );
}
