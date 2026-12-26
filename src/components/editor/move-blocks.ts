import type { PlateEditor } from 'platejs/react';

import { type Path, type TElement, KEYS } from 'platejs';

import { groupSize, nextPlace, planMove } from './block-moves';
import { type PicturePosition, type WikiImageElement, positionProps } from './picture-position';

/** Moves the block at `from`, with what's in it, to before the block at `before`. */
export function moveBlock(editor: PlateEditor, from: number, before: number) {
  const move = planMove(editor.children, from, before);
  if (!move) return;
  const { size, to } = move;

  editor.tf.withoutNormalizing(() => {
    for (let i = from; move.indent !== 0 && i < from + size; i++) {
      const indent = Number(editor.children[i].indent ?? 0) + move.indent;

      if (indent > 0) editor.tf.setNodes({ indent }, { at: [i] });
      else editor.tf.unsetNodes([KEYS.indent], { at: [i] });
    }
    for (let i = 0; i < size; i++) {
      if (to < from) editor.tf.moveNodes({ at: [from + i], to: [to + i] });
      else editor.tf.moveNodes({ at: [from], to: [to + size - 1] });
    }
  });
}

/** Puts a picture, or another block that can have text beside it, on another side of the text. */
export function placeBlock(editor: PlateEditor, at: Path, position: PicturePosition) {
  const block = editor.api.node<TElement>(at)![0];
  // Only pictures have a width of their own
  const { set, unset } =
    block.type === KEYS.img ? positionProps(block as WikiImageElement, position) : { set: { float: position }, unset: [] };

  editor.tf.withoutNormalizing(() => {
    if (unset.length > 0) editor.tf.unsetNodes(unset, { at });
    editor.tf.setNodes(set, { at });
  });
}

export function canMoveBlock(editor: PlateEditor, index: number, direction: 'down' | 'up') {
  return nextPlace(editor.children, index, direction) !== null;
}

export function moveBlockOne(editor: PlateEditor, index: number, direction: 'down' | 'up') {
  const before = nextPlace(editor.children, index, direction);
  if (before !== null) moveBlock(editor, index, before);
}

function withoutIds<T extends object>(node: T): T {
  const { id: _, ...rest } = node as T & { id?: unknown; children?: object[] };

  return { ...rest, ...(rest.children && { children: rest.children.map(withoutIds) }) } as T;
}

export function duplicateBlock(editor: PlateEditor, index: number) {
  const end = index + groupSize(editor.children, index);
  // The editor gives the copies ids of their own.
  const copies = editor.children.slice(index, end).map((node) => withoutIds(node as TElement));

  editor.tf.insertNodes(copies, { at: [end] });
}

export function deleteBlock(editor: PlateEditor, index: number) {
  const size = groupSize(editor.children, index);

  editor.tf.withoutNormalizing(() => {
    for (let i = 0; i < size; i++) editor.tf.removeNodes({ at: [index] });
  });
}

/** The block of the page that the cursor is in. */
export function currentBlock(editor: PlateEditor): number | null {
  return editor.selection?.anchor.path[0] ?? null;
}
