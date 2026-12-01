import SongBrowser, { type BrowserGroup } from '../components/SongBrowser';
import { groupByLanguage, languageId, songs } from '../data/songs';
import { searchIndex } from '../lib/search';

export default function Home() {
  // Only what the song list needs is sent to the browser: the lyrics go in as
  // search text, already lowercased, and are never shown on this page.
  const groups: BrowserGroup[] = groupByLanguage().map((group) => ({
    language: group.language,
    id: languageId(group.language),
    songs: group.songs.map((song) => ({
      slug: song.slug,
      title: song.title,
      language: song.language,
      search: searchIndex(song.title, song.lyrics),
    })),
  }));

  return (
    <>
      <section className="hero">
        <h1>My Songs</h1>
        <p>
          {songs.length} songs in {groups.length} languages
        </p>
      </section>

      <SongBrowser groups={groups} />
    </>
  );
}
