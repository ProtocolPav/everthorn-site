'use client';

import * as React from 'react';

import type { PlateElementProps } from 'platejs/react';

import { useToggleButton, useToggleButtonState } from '@platejs/toggle/react';
import { CaretRightIcon } from '@phosphor-icons/react';
import { PlateElement, useReadOnly } from 'platejs/react';

import { cn } from '@/lib/utils';

export function ToggleElement(props: PlateElementProps) {
  const state = useToggleButtonState(props.element.id as string);
  const { buttonProps, open } = useToggleButton(state);
  const readOnly = useReadOnly();

  // Readers can press the whole line, apart from the links in it.
  const pressLine = (event: React.MouseEvent) => {
    if (!(event.target as Element).closest('a, button')) buttonProps.onClick(event);
  };

  return (
    <PlateElement
      {...props}
      className={cn('relative flow-root py-1 pl-[calc(var(--indent,0px)+1.5rem)]', readOnly && 'cursor-pointer')}
      attributes={{ ...props.attributes, ...(readOnly && { onClick: pressLine }) }}
    >
      <button
        type="button"
        contentEditable={false}
        aria-expanded={open}
        aria-label={open ? 'Fold' : 'Unfold'}
        className="absolute top-0.5 left-[calc(var(--indent,0px)-0.25rem)] flex size-6 cursor-pointer select-none items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        {...buttonProps}
      >
        <CaretRightIcon
          weight="bold"
          className={cn('size-3.5 transition-transform duration-150 motion-reduce:transition-none', open && 'rotate-90')}
        />
      </button>
      {props.children}
    </PlateElement>
  );
}
