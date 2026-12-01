// Runs after `npm run build` (see "postbuild" in package.json).
//
// Works around a Next.js bug when building on Windows. Next.js saves the data
// it preloads for each page as files named like
//   out/lyrics/lailakame/__next.lyrics.$d$slug.__PAGE__.txt
// but on Windows it writes them as folders instead:
//   out/lyrics/lailakame/__next.lyrics/$d$slug/__PAGE__.txt
// so the browser gets "404 not found" when it asks for them. This script moves
// them to the names the browser asks for. Builds on Linux and macOS are already
// correct, so there it finds nothing to do.

import { existsSync } from 'node:fs';
import { readdir, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';

/** Paths of all files under dir, as lists of names: ['$d$slug', '__PAGE__.txt']. */
async function filesIn(dir) {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      for (const nested of await filesIn(join(dir, entry.name))) files.push([entry.name, ...nested]);
    } else {
      files.push([entry.name]);
    }
  }
  return files;
}

async function fix(dir) {
  let moved = 0;
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const path = join(dir, entry.name);
    if (entry.name.startsWith('__next.')) {
      for (const parts of await filesIn(path)) {
        await rename(join(path, ...parts), join(dir, [entry.name, ...parts].join('.')));
        moved++;
      }
      await rm(path, { recursive: true });
    } else {
      moved += await fix(path);
    }
  }
  return moved;
}

// No out/ folder means the site wasn't exported (e.g. `output: 'export'` was removed
// from next.config.ts), so there is nothing to fix.
const moved = existsSync('out') ? await fix('out') : 0;
if (moved > 0) console.log(`Fixed ${moved} preload files written as folders by the Windows build.`);
