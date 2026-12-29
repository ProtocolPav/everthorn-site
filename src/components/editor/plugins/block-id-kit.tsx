'use client';

import { NodeIdPlugin } from '@platejs/core';

/** Gives every block an id: for links to headings, toggles, and selecting cells in a table. */
export const BlockIdKit = [
  NodeIdPlugin.configure({
    options: { initialValueIds: 'always', reuseId: true },
  }),
];
