/** Lowercases text and collapses line breaks and spaces, so searches match across lines. */
export function normalize(text: string): string {
  return text.toLowerCase().replace(/\s+/g, ' ').trim();
}

/**
 * The parts of a text in English letters, with spelling differences smoothed out,
 * so "kattu", "kaattu" and "kaatu" all match, as do "nee"/"ni" and "thudichu"/"tudichu".
 * Other scripts and punctuation are left out.
 */
export function looseSpelling(text: string): string {
  return normalize(text)
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/([kgcjtdpbsz])h/g, '$1') // th → t, dh → d, zh → z, ...
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/w/g, 'v')
    .replace(/f/g, 'p')
    .replace(/([a-z])\1+/g, '$1') // kk → k, aa → a, ...
    .trim();
}

/** Everything a song can be found by: title and lyrics as written, plus their loose spelling. */
export function searchIndex(title: string, lyrics: string): string {
  const text = `${title}\n${lyrics}`;
  return `${normalize(text)}\n${looseSpelling(text)}`;
}

/** Returns a test for whether a song's search index matches what was typed. */
export function matcher(query: string): (index: string) => boolean {
  const exact = normalize(query);
  // Loose spelling shrinks text ("zzzz" → "z"), and one or two letters would match almost
  // every song, so it only helps from three letters on.
  const loose = looseSpelling(query);
  const useLoose = loose.length >= 3;
  return (index) => index.includes(exact) || (useLoose && index.includes(loose));
}
