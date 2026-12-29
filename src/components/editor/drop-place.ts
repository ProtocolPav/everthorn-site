import type { TElement } from 'platejs';
import type { PlateEditor } from 'platejs/react';

import { type Side, abovePictures, placeAt, sideOf } from './beside-text';
import { type PicturePosition, positionProps, type WikiImageElement } from './picture-position';

interface Room {
  left: number;
  right: number;
}

export interface DropPlace {
  /** The block it goes before. */
  before: number;
  /** Null when only its place in the order changes. */
  position: PicturePosition | null;
  /** On the screen: a line between two blocks, or an outline of a picture beside the text. */
  mark: { left: number; top: number; width: number; height: number; isLine: boolean };
}

/** The left and right edge of the page's text. */
export function textEdges(page: HTMLElement): Room {
  const box = page.getBoundingClientRect();
  const style = getComputedStyle(page);
  return { left: box.left + Number.parseFloat(style.paddingLeft), right: box.right - Number.parseFloat(style.paddingRight) };
}

/** What is left of the text's width at this height, next to the pictures beside it. */
export function roomAt(page: HTMLElement, y: number): Room {
  const room = textEdges(page);

  for (const element of page.querySelectorAll<HTMLElement>(':scope > [data-float]')) {
    const box = element.getBoundingClientRect();
    if (y < box.top || y > box.bottom) continue;
    const style = getComputedStyle(element);
    // On phones it's above the text instead.
    if (style.float === 'left') room.left = Math.max(room.left, box.right + Number.parseFloat(style.marginRight));
    if (style.float === 'right') room.right = Math.min(room.right, box.left - Number.parseFloat(style.marginLeft));
  }
  return room;
}

/** Whether the page is wide enough for text beside a picture. The same width as the `sm:` in the blocks. */
function hasSides() {
  return window.matchMedia('(min-width: 40rem)').matches;
}

/** The gap between two blocks that is closest to this height, for a block that has text beside it there or not. */
function closestGap(editor: PlateEditor, from: number, y: number, isBeside: boolean) {
  const blocks = editor.children;
  const gaps: { before: number; y: number; isBesidePicture: boolean }[] = [];
  let bottom = 0;

  blocks.forEach((block, i) => {
    const element = editor.api.toDOMNode(block);
    const box = element?.getBoundingClientRect();
    // Folded away, or beside the text of another block
    if (!element || !box || box.height === 0) return;
    bottom = Math.max(bottom, box.bottom);
    if (sideOf(block)) return;
    const above = i === from ? from : abovePictures(blocks, i);
    // A picture starts above the space over a heading.
    const y = isBeside ? box.top - Number.parseFloat(getComputedStyle(element).marginTop) : box.top;
    gaps.push({ before: isBeside ? i : above, y, isBesidePicture: above === i });
  });
  gaps.push({ before: blocks.length, y: bottom, isBesidePicture: false });
  return gaps.reduce((best, gap) => (Math.abs(gap.y - y) < Math.abs(best.y - y) ? gap : best));
}

/** How big the block is on this side of the text. */
function sizeBeside(editor: PlateEditor, block: TElement, box: DOMRect, side: Side, edges: Room) {
  if (block.type !== 'img') {
    // In the middle a card is narrower than the block around it.
    const { width, height } = editor.api.toDOMNode(block)!.querySelector('[data-drag-block]')?.getBoundingClientRect() ?? box;
    return { width, height };
  }
  const picture = editor.api.toDOMNode(block)!.querySelector('img')!.getBoundingClientRect();
  const wanted = Number(positionProps(block as WikiImageElement, side).set.width);
  const width = Math.min(wanted, (edges.right - edges.left) * 0.6);
  return { width, height: (width * picture.height) / picture.width };
}

/**
 * Where the block at `from` goes when it's dropped now.
 * @param mouse where the mouse is
 * @param start where the mouse was in the block when the drag began, from its left and top
 */
export function dropPlace(editor: PlateEditor, from: number, mouse: { x: number; y: number }, start: { x: number; y: number }): DropPlace {
  const page = editor.api.toDOMNode(editor)!;
  const block = editor.children[from];
  const box = editor.api.toDOMNode(block)!.getBoundingClientRect();
  const edges = textEdges(page);
  const middle = (mouse.x - start.x + box.width / 2 - edges.left) / (edges.right - edges.left);
  const position = hasSides() ? placeAt(block, middle) : null;

  if (position !== 'left' && position !== 'right') {
    const gap = closestGap(editor, from, mouse.y, !position && !!sideOf(block));
    const { left, right } = gap.isBesidePicture ? roomAt(page, gap.y + 4) : edges;
    return { before: gap.before, position, mark: { left, top: gap.y - 1.5, width: right - left, height: 3, isLine: true } };
  }

  // Its top follows the mouse, wherever in the picture the mouse is.
  const gap = closestGap(editor, from, mouse.y - start.y, true);
  const { width, height } = sizeBeside(editor, block, box, position, edges);
  let top = gap.y;
  // Pictures never share a line, so it goes under the ones before it.
  editor.children.slice(0, gap.before).forEach((other, i) => {
    if (i !== from && sideOf(other)) top = Math.max(top, editor.api.toDOMNode(other)?.getBoundingClientRect().bottom ?? 0);
  });
  const left = position === 'left' ? edges.left : edges.right - width;
  return { before: gap.before, position, mark: { left, top: top + 6, width, height, isLine: false } };
}
