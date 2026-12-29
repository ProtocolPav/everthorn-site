import type { TElement } from 'platejs';

import { abovePictures, sideOf } from './beside-text';

type Block = Pick<TElement, 'type'> & { float?: unknown; indent?: number };

const indentOf = (block: Block) => block.indent ?? 0;

/** The toggle a block is in, or -1. Being in one is only a matter of indent. */
export function toggleAround(blocks: Block[], index: number): number {
  if (!blocks[index]) return -1;
  let indent = indentOf(blocks[index]);

  for (let i = index - 1; i >= 0 && indent > 0; i--) {
    if (indentOf(blocks[i]) >= indent) continue;
    if (blocks[i].type === 'toggle') return i;
    indent = indentOf(blocks[i]);
  }
  return -1;
}

/** How many blocks go where this one goes: a toggle takes along what's in it. */
export function groupSize(blocks: Block[], index: number): number {
  if (blocks[index]?.type !== 'toggle') return 1;
  let end = index + 1;

  while (end < blocks.length && indentOf(blocks[end]) > indentOf(blocks[index])) end++;
  return end - index;
}

export interface BlockMove {
  from: number;
  size: number;
  /** Where the first one ends up. */
  to: number;
  /** What to add to the indents, for going in or out of a toggle. */
  indent: number;
}

/** Moves a block, and what's in it, to before the block at `before`. Null when that changes nothing. */
export function planMove(blocks: Block[], from: number, before: number): BlockMove | null {
  const size = groupSize(blocks, from);
  const end = from + size;

  if (before >= from && before <= end) return null;

  const base = (index: number) => {
    const toggle = toggleAround(blocks, index);
    return toggle === -1 ? 0 : indentOf(blocks[toggle]) + 1;
  };

  return {
    from,
    size,
    to: before > from ? before - size : before,
    indent: base(before) - base(from),
  };
}

/**
 * What `planMove` needs to move a block one place up or down, past a whole toggle at once. Null at the ends.
 * Text goes past other text together with the pictures beside it, or it would seem to stay where it is.
 */
export function nextPlace(blocks: Block[], index: number, direction: 'down' | 'up'): number | null {
  const isBeside = !!sideOf(blocks[index]);

  if (direction === 'down') {
    let next = index + groupSize(blocks, index);
    while (!isBeside && next < blocks.length && sideOf(blocks[next])) next++;
    return next < blocks.length ? next + groupSize(blocks, next) : null;
  }

  const own = toggleAround(blocks, index);
  let previous = index - 1;
  while (!isBeside && previous >= 0 && sideOf(blocks[previous])) previous--;
  if (previous < 0) return null;

  for (let toggle = toggleAround(blocks, previous); toggle !== -1 && toggle !== own; toggle = toggleAround(blocks, previous)) {
    previous = toggle;
  }
  return isBeside ? previous : abovePictures(blocks, previous);
}
