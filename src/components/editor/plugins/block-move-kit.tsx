'use client';

import { ElementApi, KEYS, PathApi } from 'platejs';
import { createPlatePlugin } from 'platejs/react';

import { currentBlock, moveBlockOne } from '@/components/editor/move-blocks';
import { BlockHandle } from '@/components/ui/block-handle';

/** Moving, copying and deleting whole blocks: with a handle beside them, or Alt + Shift + an arrow. */
export const BlockMoveKit = [
  createPlatePlugin({
    key: 'block-move',
    handlers: {
      onKeyDown: ({ editor, event }) => {
        if (!event.altKey || !event.shiftKey || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return;
        const index = currentBlock(editor);
        if (index === null) return;
        event.preventDefault();
        moveBlockOne(editor, index, event.key === 'ArrowUp' ? 'up' : 'down');
        // Without this the editor's own shortcut runs too, and it selects the next line.
        return true;
      },
    },
    render: { afterEditable: BlockHandle },
  }).overrideEditor(({ editor, tf: { insertBreak } }) => ({
    transforms: {
      // On a picture, a map or a video there is no text to split. Without this nobody could write under one that comes last.
      insertBreak() {
        const selected = editor.api.node({ block: true, match: (node) => ElementApi.isElement(node) && editor.api.isVoid(node) });
        if (!selected) return insertBreak();
        editor.tf.insertNodes({ type: KEYS.p, children: [{ text: '' }] }, { at: PathApi.next(selected[1]), select: true });
      },
    },
  })),
];
