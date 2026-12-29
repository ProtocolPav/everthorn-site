import type { TElement } from 'platejs';

import type { PicturePosition } from './picture-position';

export type Side = 'left' | 'right';

type Block = Pick<TElement, 'type'> & { float?: unknown; size?: unknown; slug?: unknown };

/** Blocks that are beside the text even when nobody chose a side. */
const FIRST_SIDE: Record<string, Side> = { fact_box: 'right', page_card: 'left' };

/** A card that takes the whole width: a wide one, or one without a page yet. */
function isAcross({ type, size, slug }: Block) {
  return type === 'page_card' && (size === 'wide' || !slug);
}

/** The side a block is on when text goes around it. */
export function sideOf(block: Block): Side | undefined {
  if (isAcross(block) || block.float === 'middle') return undefined;
  if (block.float === 'left' || block.float === 'right') return block.float;
  return FIRST_SIDE[block.type];
}

/** The places a block can be dragged to, apart from up and down. */
export function placesOf(block: Block): 'any' | 'sides' | null {
  if (block.type === 'fact_box') return 'sides';
  return block.type === 'img' || (block.type === 'page_card' && !isAcross(block)) ? 'any' : null;
}

/** How far from the edge of the text the middle of a picture has to be to go to that side. */
const SIDE_ZONE = 0.36;

/** Where a block goes when its middle is dragged to here, from 0 at the left of the text to 1 at the right. */
export function placeAt(block: Block, middle: number): PicturePosition | null {
  const places = placesOf(block);

  if (!places) return null;
  if (places === 'sides') return middle < 0.5 ? 'left' : 'right';
  if (middle < SIDE_ZONE) return 'left';
  if (middle > 1 - SIDE_ZONE) return 'right';
  // One that already has the page to itself keeps its width.
  return sideOf(block) ? 'middle' : null;
}

/**
 * The place above the block at `index` and above the pictures beside it. Those come right before it,
 * so anything put in between would take the pictures away from their text.
 */
export function abovePictures(blocks: Block[], index: number): number {
  let place = index;
  while (place > 0 && sideOf(blocks[place - 1])) place--;
  return place;
}
