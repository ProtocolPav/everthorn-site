'use client';

import * as React from 'react';

import { UploadSimpleIcon } from '@phosphor-icons/react';

import { Button } from '@/components/ui/button';
import { IMAGE_TYPES } from '@/lib/images';

/** Asks for pictures from the device. */
export function PictureUploadButton({
  children = 'Upload',
  multiple = false,
  onChoose,
  ...props
}: Omit<React.ComponentProps<typeof Button>, 'onClick'> & {
  multiple?: boolean;
  onChoose: (files: File[]) => void;
}) {
  const input = React.useRef<HTMLInputElement>(null);

  return (
    <>
      <Button variant="outline" {...props} onClick={() => input.current?.click()}>
        <UploadSimpleIcon />
        {children}
      </Button>
      <input
        ref={input}
        type="file"
        multiple={multiple}
        hidden
        accept={IMAGE_TYPES.join(',')}
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          event.target.value = '';
          if (files.length > 0) onChoose(files);
        }}
      />
    </>
  );
}
