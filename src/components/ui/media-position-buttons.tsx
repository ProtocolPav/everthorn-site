'use client';

import type { TImageElement } from 'platejs';

import { useEditorRef } from 'platejs/react';

import { Button } from '@/components/ui/button';
import {
  type PicturePosition,
  picturePosition,
  positionProps,
} from '@/components/editor/picture-position';
import { cn } from '@/lib/utils';

const POSITIONS: { value: PicturePosition; label: string; picture: string; lines: string }[] = [
  { value: 'left', label: 'Left, with text around it', picture: 'M2 3h6v6H2z', lines: 'M10 3.5h4M10 6h4M10 8.5h4M2 11.5h12M2 14h12' },
  { value: 'middle', label: 'In the middle', picture: 'M4.5 4.5h7v6h-7z', lines: 'M2 2h12M2 13.5h12' },
  { value: 'right', label: 'Right, with text around it', picture: 'M8 3h6v6H8z', lines: 'M2 3.5h4M2 6h4M2 8.5h4M2 11.5h12M2 14h12' },
  { value: 'full', label: 'As wide as the page', picture: 'M2 4.5h12v6H2z', lines: 'M2 2h12M2 13.5h12' },
];

/** Where a picture sits, and whether the text goes around it. */
export function MediaPositionButtons({ element }: { element: TImageElement }) {
  const editor = useEditorRef();
  const current = picturePosition(element);

  return (
    <div role="group" aria-label="Position" className="flex">
      {POSITIONS.map(({ value, label, picture, lines }) => (
        <Button
          key={value}
          size="sm"
          variant="ghost"
          aria-label={label}
          title={label}
          aria-pressed={value === current}
          className={cn('px-2 text-muted-foreground', value === current && 'bg-accent text-foreground dark:bg-accent')}
          onClick={() => {
            const { set, unset } = positionProps(element, value);
            const at = editor.api.findPath(element);
            editor.tf.withoutNormalizing(() => {
              editor.tf.unsetNodes(unset, { at });
              editor.tf.setNodes(set, { at });
            });
          }}
        >
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" aria-hidden>
            <path d={picture} fill="currentColor" stroke="none" />
            <path d={lines} />
          </svg>
        </Button>
      ))}
    </div>
  );
}
