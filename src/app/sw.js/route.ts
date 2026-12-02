import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { songs } from '../../data/songs';

// Built once into out/sw.js when you run `npm run build`.
export const dynamic = 'force-static';

// Serves /sw.js, the offline service worker, with the list of pages to save
// taken from songs.ts — new songs are included on the next build.
export function GET() {
  const worker = readFileSync(join(process.cwd(), 'src/service-worker.js'), 'utf8');
  const pages = ['/', '/setlists', '/setlist', '/pads', ...songs.map((song) => `/lyrics/${song.slug}`)];
  // A new version on every build makes browsers install the new worker and re-save every page.
  const version = Date.now().toString(36);
  const header = `const VERSION = ${JSON.stringify(version)};\nconst PAGES = ${JSON.stringify(pages)};\n\n`;
  return new Response(header + worker, {
    headers: { 'Content-Type': 'text/javascript; charset=utf-8' },
  });
}
