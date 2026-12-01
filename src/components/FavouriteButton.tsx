'use client';

import { toggleFavourite, useFavourites } from '../lib/favourites';

/** Star button that adds a song to (or removes it from) the favourites on this device. */
export default function FavouriteButton({ slug, title, large = false }: { slug: string; title: string; large?: boolean }) {
  const active = useFavourites().includes(slug);
  const label = active ? `Remove ${title} from favourites` : `Add ${title} to favourites`;

  return (
    <button
      type="button"
      className={large ? 'fav-button fav-button-large' : 'fav-button'}
      aria-pressed={active}
      aria-label={label}
      title={active ? 'Remove from favourites' : 'Add to favourites'}
      onClick={() => toggleFavourite(slug)}
    >
      <svg viewBox="0 0 24 24" width={large ? 22 : 18} height={large ? 22 : 18} aria-hidden="true">
        <path d="M12 3.5l2.6 5.3 5.9.9-4.25 4.1 1 5.8L12 16.9l-5.25 2.7 1-5.8L3.5 9.7l5.9-.9z" />
      </svg>
    </button>
  );
}
