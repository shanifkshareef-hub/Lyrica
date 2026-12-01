import type { Metadata } from 'next';
import SetlistLibrary from '../../components/SetlistLibrary';
import { songs } from '../../data/songs';

export const metadata: Metadata = {
  title: 'Setlists',
  description: 'Songs in order for an event, to share as a link and swipe through.',
};

export default function SetlistsPage() {
  const titles = Object.fromEntries(songs.map((song) => [song.slug, song.title]));

  return (
    <>
      <section className="hero">
        <h1>Setlists</h1>
        <p>Songs in order for an event. Share a setlist as a link, then swipe through the songs while you sing.</p>
      </section>

      <SetlistLibrary titles={titles} />
    </>
  );
}
