import type { TElement } from 'platejs';

import type { PicturePosition } from './picture-position';

export type Side = 'left' | 'right';

type Block = Pick<TElement, 'type'> & { float?: unknown };

/** Blocks that are beside the text even when nobody chose a side. */
const ALWAYS_BESIDE: Record<string, Side> = { fact_box: 'right' };

/** The side a block is on when text goes around it. */
export function sideOf(block: Block): Side | undefined {
  if (block.float === 'left' || block.float === 'right') return block.float;
  return ALWAYS_BESIDE[block.type];
}

/** The places a block can be dragged to, apart from up and down. */
export function placesOf(block: Block): 'any' | 'sides' | null {
  if (block.type in ALWAYS_BESIDE) return 'sides';
  return block.type === 'img' ? 'any' : null;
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
