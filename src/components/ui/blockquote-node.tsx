'use client';

import { type PlateElementProps, PlateElement } from 'platejs/react';

export function BlockquoteElement(props: PlateElementProps) {
  return (
    <PlateElement
      as="blockquote"
      // `flow-root` keeps the line on its own side of a picture on the left
      className="my-1 flow-root border-l-2 border-foreground/25 pl-6 italic"
      {...props}
    />
  );
}
