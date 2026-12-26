'use client';

import { createPlatePlugin } from 'platejs/react';

/** A hint says what belongs in one paragraph, so the next one that Enter makes doesn't repeat it. */
export const HintKit = [
  createPlatePlugin({ key: 'hint' }).overrideEditor(({ editor, tf: { insertBreak } }) => ({
    transforms: {
      insertBreak() {
        insertBreak();
        const block = editor.api.block();
        if (block?.[0].hint) editor.tf.unsetNodes('hint', { at: block[1] });
      },
    },
  })),
];
