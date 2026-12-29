'use client';

import type { TElement } from 'platejs';
import type { PlateElementProps } from 'platejs/react';

import { NodeApi } from 'platejs';
import { PlateElement, useReadOnly } from 'platejs/react';

import { cn } from '@/lib/utils';

interface TParagraphElement extends TElement {
  /** What to write here. Only writers see it, while the paragraph is empty. */
  hint?: string;
}

export function ParagraphElement(props: PlateElementProps<TParagraphElement>) {
  const readOnly = useReadOnly();
  const { element } = props;
  const hint = !readOnly && element.hint && !NodeApi.string(element) ? element.hint : undefined;

  return (
    <PlateElement
      {...props}
      attributes={{ ...props.attributes, 'data-hint': hint } as typeof props.attributes}
      className={cn('m-0 px-0 py-1')}
    >
      {props.children}
    </PlateElement>
  );
}
