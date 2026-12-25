'use client';

import * as React from 'react';

import { ImageIcon } from 'lucide-react';
import { KEYS } from 'platejs';
import { useEditorRef } from 'platejs/react';

import { insertBlock } from '@/components/editor/transforms';

import { ToolbarButton } from './toolbar';

/** Puts a block in the text that asks for the picture. */
export function ImageToolbarButton(props: React.ComponentProps<typeof ToolbarButton>) {
  const editor = useEditorRef();

  return (
    <ToolbarButton
      {...props}
      tooltip="Picture"
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => insertBlock(editor, KEYS.img)}
    >
      <ImageIcon />
    </ToolbarButton>
  );
}
