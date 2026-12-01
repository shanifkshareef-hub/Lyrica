/** Lowercases text and collapses line breaks and spaces, so searches match across lines. */
export function normalize(text: string): string {
  return text.toLowerCase().replace(/\s+/g, ' ').trim();
}
