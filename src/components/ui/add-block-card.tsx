'use client';

import * as React from 'react';

import type { TElement } from 'platejs';

import { XIcon } from '@phosphor-icons/react';
import { useEditorRef } from 'platejs/react';

import { Button } from '@/components/ui/button';

/** What stands in for a block that still needs something from the writer. Readers never see it. */
export function AddBlockCard({
  children,
  element,
  icon,
  title,
}: {
  children: React.ReactNode;
  element: TElement;
  icon: React.ReactNode;
  title: string;
}) {
  const editor = useEditorRef();

  return (
    <div
      data-slot="add-block-card"
      className="relative rounded-lg border bg-card p-4 text-sm"
    >
      <Button
        variant="ghost"
        size="icon"
        aria-label="Remove"
        className="absolute top-2 right-2 size-8 text-muted-foreground"
        onClick={() =>
          editor.tf.removeNodes({ at: editor.api.findPath(element) })
        }
      >
        <XIcon />
      </Button>
      <p className="mb-3 flex items-center gap-2 pr-8 [&_svg]:size-4.5 [&_svg]:text-muted-foreground">
        {icon}
        {title}
      </p>
      {children}
    </div>
  );
}
