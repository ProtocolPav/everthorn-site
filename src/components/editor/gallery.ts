import type { TElement } from 'platejs';

export const GALLERY = 'gallery';

export interface GalleryElement extends TElement {
  pictures?: { url: string }[];
}

export interface TileSize {
  /** Of the 6 columns there are on a wide page. */
  wide: 2 | 3 | 6;
  /** Of the 2 columns on a phone. */
  narrow: 1 | 2;
}

/** How big each picture in a gallery is, so that no row has a gap. Larger ones come first. */
export function tileSizes(count: number): TileSize[] {
  const pairs = count === 1 ? 0 : [0, 4, 2][count % 3];

  return Array.from({ length: count }, (_, index) => ({
    wide: count === 1 ? 6 : index < pairs ? 3 : 2,
    narrow: index === 0 && count % 2 === 1 ? 2 : 1,
  }));
}

/** The list with one item moved. */
export function moveItem<T>(items: T[], from: number, to: number): T[] {
  const next = [...items];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}
