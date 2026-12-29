'use client';

import * as React from 'react';

import {
  ArrowDownIcon,
  ArrowUpIcon,
  CopyIcon,
  DotsSixVerticalIcon,
  TrashIcon,
} from '@phosphor-icons/react';
import { useEditorRef, useEditorSelector } from 'platejs/react';

import {
  canMoveBlock,
  currentBlock,
  deleteBlock,
  duplicateBlock,
  moveBlockOne,
} from '@/components/editor/move-blocks';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

import { ToolbarButton } from './toolbar';

/** What can be done with a whole block. */
export function BlockMenuContent({
  index,
  ...props
}: React.ComponentProps<typeof DropdownMenuContent> & { index: number }) {
  const editor = useEditorRef();

  return (
    <DropdownMenuContent
      data-slot="block-menu"
      align="start"
      className="ignore-click-outside/toolbar min-w-52 data-[state=closed]:pointer-events-none [&_[role=menuitem]]:pointer-coarse:h-11"
      {...props}
    >
      <DropdownMenuItem
        disabled={!canMoveBlock(editor, index, 'up')}
        onSelect={() => moveBlockOne(editor, index, 'up')}
      >
        <ArrowUpIcon />
        Move up
        <DropdownMenuShortcut className="pointer-coarse:hidden">⌥⇧↑</DropdownMenuShortcut>
      </DropdownMenuItem>
      <DropdownMenuItem
        disabled={!canMoveBlock(editor, index, 'down')}
        onSelect={() => moveBlockOne(editor, index, 'down')}
      >
        <ArrowDownIcon />
        Move down
        <DropdownMenuShortcut className="pointer-coarse:hidden">⌥⇧↓</DropdownMenuShortcut>
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => duplicateBlock(editor, index)}>
        <CopyIcon />
        Duplicate
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem variant="destructive" onSelect={() => deleteBlock(editor, index)}>
        <TrashIcon />
        Delete
      </DropdownMenuItem>
    </DropdownMenuContent>
  );
}

/** The same menu for the block with the cursor, where there is no mouse to show a handle. */
export function BlockMenuToolbarButton() {
  const editor = useEditorRef();
  const index = useEditorSelector((editor) => currentBlock(editor), []);

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <ToolbarButton tooltip="Move or delete this block" aria-label="Move or delete this block" disabled={index === null}>
          <DotsSixVerticalIcon weight="bold" />
        </ToolbarButton>
      </DropdownMenuTrigger>
      {index !== null && (
        <BlockMenuContent
          index={index}
          onCloseAutoFocus={(event) => {
            // Back to the text instead of the button, so the next tap isn't lost.
            event.preventDefault();
            editor.tf.focus();
          }}
        />
      )}
    </DropdownMenu>
  );
}
