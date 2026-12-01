import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import AutoScroll from '../../../components/AutoScroll';
import FavouriteButton from '../../../components/FavouriteButton';
import LyricsZoom from '../../../components/LyricsZoom';
import TrackRecent from '../../../components/TrackRecent';
import { languageId, songs } from '../../../data/songs';

interface Props {
  params: Promise<{ slug: string }>;
}

// One page per song in songs.ts, built ahead of time. Any other address shows "not found".
export const dynamicParams = false;

export function generateStaticParams() {
  return songs.map((song) => ({ slug: song.slug }));
}

function findSong(slug: string) {
  const song = songs.find((s) => s.slug === slug);
  if (!song) notFound();
  return song;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const song = findSong((await params).slug);
  return { title: song.title, description: `Lyrics of ${song.title} (${song.language})` };
}

export default async function LyricsPage({ params }: Props) {
  const song = findSong((await params).slug);

  return (
    <>
      <TrackRecent slug={song.slug} />
      <Link className="back" href="/">
        ← Back to songs
      </Link>

      <article>
        <header className="lyrics-header">
          <div className="lyrics-title">
            <h1>{song.title}</h1>
            <FavouriteButton slug={song.slug} title={song.title} large />
          </div>
          <div className="lyrics-toolbar">
            <div className="badges">
              <Link className="badge" href={`/#${languageId(song.language)}`}>
                {song.language}
              </Link>
            </div>
            <LyricsZoom />
          </div>
        </header>

        <div className="lyrics">{song.lyrics}</div>

        <AutoScroll />
      </article>
    </>
  );
}
