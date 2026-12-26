'use client';

import { SlashInputPlugin, SlashPlugin } from '@platejs/slash-command/react';
import { type SlateEditor, type TComboboxInputElement, KEYS } from 'platejs';

import type { PlateElementProps } from 'platejs/react';

import { type SlashGroup, SlashInputElement } from '@/components/ui/slash-node';

/** The "/" menu, with the blocks that only this editor has, and the blocks it stays closed in. */
export const slashKit = (ownGroups: SlashGroup[] = [], notIn: string[] = []) => [
  SlashPlugin.configure({
    options: {
      triggerQuery: (editor: SlateEditor) =>
        !editor.api.some({
          match: { type: [editor.getType(KEYS.codeBlock), ...notIn] },
        }),
    },
  }),
  SlashInputPlugin.withComponent((props: PlateElementProps<TComboboxInputElement>) => (
    <SlashInputElement {...props} ownGroups={ownGroups} />
  )),
];
