import type { Metadata } from 'next';
import PadRoom from '../../components/PadRoom';
import { songSummaries } from '../../data/songs';

export const metadata: Metadata = {
  title: 'Pads',
  description: 'Ambient pads in any key, to play under songs.',
};

export default function PadsPage() {
  return (
    <>
      <section className="hero">
        <h1>Pads</h1>
        <p>Ambient pads to play under songs. Pick a sound, then tap a key.</p>
      </section>

      <PadRoom songTitles={songSummaries().map((song) => song.title)} />
    </>
  );
}
