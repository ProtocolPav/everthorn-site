'use client';

import { SlashInputPlugin, SlashPlugin } from '@platejs/slash-command/react';
import { type SlateEditor, type TComboboxInputElement, KEYS } from 'platejs';

import type { PlateElementProps } from 'platejs/react';

import { type SlashGroup, SlashInputElement } from '@/components/ui/slash-node';

/** The "/" menu, with the blocks that only this editor has. */
export const slashKit = (ownGroups: SlashGroup[] = []) => [
  SlashPlugin.configure({
    options: {
      triggerQuery: (editor: SlateEditor) =>
        !editor.api.some({
          match: { type: editor.getType(KEYS.codeBlock) },
        }),
    },
  }),
  SlashInputPlugin.withComponent((props: PlateElementProps<TComboboxInputElement>) => (
    <SlashInputElement {...props} ownGroups={ownGroups} />
  )),
];
