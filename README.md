# Lyrica

A small website for song lyrics, grouped by language (Hindi, Malayalam, Tamil). Built with [Next.js](https://nextjs.org) and React, exported as a fully static site.

## Features

- **Songs grouped by language**, sorted A–Z within each group, with chips to jump to a language.
- **Search** by title or by any words in the lyrics. For lyrics typed in English letters, small spelling differences don't matter: "kattu", "kaattu" and "kaatu" find the same songs. The search is kept in the address (`/?q=…`), so pressing Back from a song brings it back.
- **Favourites:** tap the ★ on a song card or lyrics page. Favourites appear at the top of the home page.
- **Auto-scroll:** the bar under the lyrics scrolls them for you, at 10 speeds. It stops at the end of the song.
- **Keep the screen on** while reading lyrics (the ☀ button in the same bar), on browsers that support it.
- **Setlists:** songs in order for an event, under **Setlists** in the header. Create one, add songs (from the setlist page, or with the list button next to ★ on any lyrics page), reorder them, then press **Start**. Each song shows "Song 3 of 8 · Next: …"; swipe left/right, use the ‹ › buttons, or press ←/→ (page-turner pedals work too) to move between songs.
- **Sharing a setlist:** **Copy link** or **Share…** gives a link like `/setlist?name=Onam%202026&songs=lailakame,ore-nila`. The setlist is inside the link itself, so no account is needed. Whoever opens it can play it, or **Save to my setlists** to get their own copy to change.
- **Zoom** buttons on each lyrics page to make the text bigger or smaller (80%–200%). The chosen size is remembered for every song.
- **Pads:** ambient pads to play under songs, under **Pads** in the header. 12 keys, 7 sounds, crossfading between keys, chord shapes (root + 5th, major, minor, root), octave, brightness, space (reverb) and volume. Six sounds (Warm, Shimmer, Strings, Air, Drone, Glass) are made in the browser (Web Audio), so they always work offline. **Ambient** is a recorded pad, looped and shifted to each key, in major or minor (the other chord shapes don't apply to a recording); it works offline once it has played with internet. **Song keys** saves each song's key and sound to jump to during a service.
- **Floating pad button** on every other page: the pad keeps playing while you open lyrics, and the button in the corner plays or fades it out, changes key or sound, and sets the volume.
- **Keyboard shortcuts:** on lyrics pages opened from a setlist, ← → move between songs. On the Pads page only: <kbd>A W S E D F T G Y H U J</kbd> play C to B, <kbd>1</kbd>–<kbd>7</kbd> pick a sound, <kbd>Space</kbd> fades out, and ← → step through song keys. Pad shortcuts never work on other pages, so Space and the arrow keys still scroll lyrics there.
- Favourites, setlists and all settings are saved on the device itself. There are no accounts, so they don't move between your phone and laptop (share a setlist's link to move it).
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

## Adding a pad sound

Pad sounds live in the `SOUNDS` list in [`src/lib/pads/engine.ts`](src/lib/pads/engine.ts). Add an entry there and it appears on the Pads page, in the floating button's panel and in the Song keys list. The comments in `SoundPreset`, `Layer` and `Sample` explain each setting; the existing sounds are good starting points.

**A recorded pad**, like Ambient:

1. Put the audio file in `public/sounds/`, with a name in lowercase letters and hyphens, such as `public/sounds/soft-strings.mp3`. MP3 is the safest format for every browser. About 30–60 seconds of a steady pad chord works best: the last 4 seconds are faded into the start to make a seamless loop.
2. Add an entry with `sample: { url: '/sounds/soft-strings.mp3', key: 2, gain: 1 }` and `layers: []`. **`key`** is the key it was recorded in (0 = C, 1 = C♯, 2 = D … 11 = B); it's shifted up or down by at most 6 semitones to reach each key.
3. Set **`reverb`** low (around 0.35) if the recording already has its own reverb, and **`cutoff`** high (around 9000) so the Brightness slider can darken it without dulling it at 100%.
4. Optionally, add a minor version as **`minorUrl`**: the same pad as a minor chord, in the same key and about as loud (`url` is then the major chord). The Chord buttons then offer Major and Minor for it; without one, they're greyed out. Ambient's `ambient-minor.mp3` is `ambient.mp3` with its F♯s and C♯s moved down a semitone, turning D major 9 into D minor 9.

Offline, phones keep a recording once it has played and never download it again, so to change one, use a new file name.

For every sound:

- **`id`** is saved on the device (settings and Song keys). Don't rename or remove it once it's in use: settings fall back to Warm, and Song keys entries using it disappear.
- **`hue`** (0–360) is the sound's colour. Pick one that isn't used yet.
- Compare loudness by ear with Warm in `npm run dev` at `/pads`, and adjust `gain` (the sample's, or the layers').
- For a sound made in the browser, keep to about 5 oscillators per note (the total of all `detune` values), so it plays smoothly on phones.
- Number keys reach the first 9 sounds; any after that are picked by tapping.

## Project structure

```
src/
  data/songs.ts                 all songs, plus helpers to group them by language
  app/layout.tsx                shared header, footer, fonts and app icons
  app/page.tsx                  home page
  app/lyrics/[slug]/page.tsx    one lyrics page per song
  app/setlists/page.tsx         your setlists
  app/setlist/page.tsx          one setlist (which one comes from the address)
  app/pads/page.tsx             ambient pads
  app/sw.js/route.ts            builds /sw.js with the list of pages to save offline
  components/SongBrowser.tsx    search box, language chips, favourites and song cards
  components/FavouriteButton.tsx  the ★ button
  components/LyricsZoom.tsx     the zoom buttons on lyrics pages
  components/AutoScroll.tsx     auto-scroll and keep-screen-on bar
  components/SetlistLibrary.tsx the list of your setlists, and creating one
  components/SetlistView.tsx    one setlist: play, share, save, reorder, add songs
  components/SetlistNav.tsx     "Song 3 of 8" bar and swiping on lyrics pages opened from a setlist
  components/AddToSetlist.tsx   the "Add to setlist" button and pop-up on lyrics pages
  components/PadRoom.tsx        the Pads page: keys, sounds, shape, song keys, keyboard shortcuts
  components/PadButton.tsx      the floating pad button and its panel (every page except /pads)
  components/ServiceWorker.tsx  turns on offline support
  lib/search.ts                 search, including loose spelling
  lib/favourites.ts             favourite songs
  lib/setlists.ts               saving setlists, and setlist links
  lib/pads/engine.ts            the pad synthesizer: sound presets, voices, recorded loops, reverb, crossfade (no UI)
  lib/pads/player.ts            the one shared pad player and its saved settings
  lib/pads/song-keys.ts         saving song keys
  lib/storage.ts                saving settings on the device
  service-worker.js             the offline logic (saves pages, serves them offline)
  styles/global.css             all styles
scripts/
  fix-windows-export.mjs        runs after each build to fix a Next.js bug on Windows
public/
  favicon.svg, icons and manifest.webmanifest (for installing as an app)
  sounds/                       recorded pad sounds
```

Files starting with `'use client'` (the ones in `components/`) run in the browser. Everything else runs only during the build.

## Deploying

`npm run build` produces a plain static site in `out/` that can be hosted anywhere, such as Vercel, Netlify, Cloudflare Pages or GitHub Pages. The site must be served over `https://` for offline support to work.

On Vercel, [`vercel.json`](vercel.json) tells Vercel the project is Next.js. This matters because the project was first set up as an Astro site, and Vercel would otherwise keep looking for the built site in `dist/`.

When building on Windows, Next.js saves some page files under the wrong names. `npm run build` fixes them automatically right after (see `scripts/fix-windows-export.mjs`), so always build with `npm run build` rather than `npx next build`.
