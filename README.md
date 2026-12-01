# Lyrica

A small website for song lyrics, grouped by language (Hindi, Malayalam, Tamil). Built with [Next.js](https://nextjs.org) and React, exported as a fully static site.

## Features

- **Songs grouped by language**, sorted A–Z within each group, with chips to jump to a language.
- **Search** by title or by any words in the lyrics. For lyrics typed in English letters, small spelling differences don't matter: "kattu", "kaattu" and "kaatu" find the same songs. The search is kept in the address (`/?q=…`), so pressing Back from a song brings it back.
- **Favourites:** tap the ★ on a song card or lyrics page. Favourites appear at the top of the home page.
- **Recently viewed:** the last 6 songs you opened, on the home page.
- **Auto-scroll:** the bar under the lyrics scrolls them for you, at 10 speeds. It stops at the end of the song.
- **Keep the screen on** while reading lyrics (the ☀ button in the same bar), on browsers that support it.
- **Zoom** buttons on each lyrics page to make the text bigger or smaller (80%–200%). The chosen size is remembered for every song.
- Favourites, recently viewed and all settings are saved on the device itself. There are no accounts, so they don't move between your phone and laptop.
- **Works offline.** After one visit with internet, every song page is saved on the device, so lyrics open even without a connection.
- Light and dark mode, following the device setting.

## Running it locally

Requires Node.js 20.9 or newer.

```sh
npm install
npm run dev       # start a dev server at http://localhost:3000
npm run build     # build the site into out/
npm run preview   # serve the built site at http://localhost:3000 to check it before deploying
```

Offline support is turned off in `npm run dev` so cached pages never hide your edits. Use `npm run build` and then `npm run preview` to try it.

## Adding a song

All songs live in [`src/data/songs.ts`](src/data/songs.ts). Add an entry to the `songs` list:

```ts
{
  slug: 'channa-mereya',
  title: 'Channa Mereya',
  language: 'Hindi',
  lyrics: `Acha chalta hoon
Duaon mein yaad rakhna

Channa mereya mereya
...`,
},
```

- **`slug`** is used in the page address (`/lyrics/channa-mereya`). Keep it unique, lowercase and hyphenated.
- **`title`** is shown on the song card and lyrics page.
- **`language`** decides which section the song appears in. A new language creates a new section automatically.
- **`lyrics`** goes between backticks. Line breaks and blank lines between verses are kept exactly as written. Lyrics can be in any script (Malayalam, Tamil, Devanagari or Latin).

Where a song sits in the file doesn't matter: the home page sorts songs by title. New songs are added to the offline list automatically on the next build.

## Project structure

```
src/
  data/songs.ts                 all songs, plus helpers to group them by language
  app/layout.tsx                shared header, footer, fonts and app icons
  app/page.tsx                  home page
  app/lyrics/[slug]/page.tsx    one lyrics page per song
  app/sw.js/route.ts            builds /sw.js with the list of pages to save offline
  components/SongBrowser.tsx    search box, language chips, favourites, recently viewed and song cards
  components/FavouriteButton.tsx  the ★ button
  components/LyricsZoom.tsx     the zoom buttons on lyrics pages
  components/AutoScroll.tsx     auto-scroll and keep-screen-on bar
  components/TrackRecent.tsx    adds the open song to "Recently viewed"
  components/ServiceWorker.tsx  turns on offline support
  lib/search.ts                 search, including loose spelling
  lib/song-lists.ts             favourites and recently viewed
  lib/storage.ts                saving settings on the device
  service-worker.js             the offline logic (saves pages, serves them offline)
  styles/global.css             all styles
scripts/
  fix-windows-export.mjs        runs after each build to fix a Next.js bug on Windows
public/
  favicon.svg, icons and manifest.webmanifest (for installing as an app)
```

Files starting with `'use client'` (the ones in `components/`) run in the browser. Everything else runs only during the build.

## Deploying

`npm run build` produces a plain static site in `out/` that can be hosted anywhere, such as Vercel, Netlify, Cloudflare Pages or GitHub Pages. The site must be served over `https://` for offline support to work.

On Vercel, [`vercel.json`](vercel.json) tells Vercel the project is Next.js. This matters because the project was first set up as an Astro site, and Vercel would otherwise keep looking for the built site in `dist/`.

When building on Windows, Next.js saves some page files under the wrong names. `npm run build` fixes them automatically right after (see `scripts/fix-windows-export.mjs`), so always build with `npm run build` rather than `npx next build`.
