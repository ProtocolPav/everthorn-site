'use client';

import type { PlateElementProps } from 'platejs/react';

import { type VariantProps, cva } from 'class-variance-authority';
import { PlateElement } from 'platejs/react';

/** The space above grows with the heading, and is always clearly more than the space below. */
const headingVariants = cva(
  'relative first:mt-0 data-[nav-target=true]:rounded-md data-[nav-target=true]:bg-(--color-highlight)',
  {
    variants: {
      variant: {
        h1: 'mt-10 mb-1.5 pb-1 font-bold font-heading text-4xl',
        h2: 'mt-7 mb-1 pb-px font-heading font-semibold text-2xl tracking-tight',
        h3: 'mt-5 mb-0.5 pb-px font-heading font-semibold text-xl tracking-tight',
        h4: 'mt-4 mb-0.5 font-heading font-semibold text-lg tracking-tight',
        h5: 'mt-4 mb-0.5 font-semibold text-lg tracking-tight',
        h6: 'mt-4 mb-0.5 font-semibold text-base tracking-tight',
      },
    },
  }
);

export function HeadingElement({
  variant = 'h1',
  ...props
}: PlateElementProps & VariantProps<typeof headingVariants>) {
  const id = props.element.id as string | undefined;

  return (
    <PlateElement
      as={variant!}
      className={headingVariants({ variant })}
      {...props}
    >
      {/* Bookmark anchor for deep-linking to headings */}
      {id && <span id={id} />}
      {props.children}
    </PlateElement>
  );
}

export function H1Element(props: PlateElementProps) {
  return <HeadingElement variant="h1" {...props} />;
}

export function H2Element(props: PlateElementProps) {
  return <HeadingElement variant="h2" {...props} />;
}

export function H3Element(props: PlateElementProps) {
  return <HeadingElement variant="h3" {...props} />;
}

export function H4Element(props: PlateElementProps) {
  return <HeadingElement variant="h4" {...props} />;
}

export function H5Element(props: PlateElementProps) {
  return <HeadingElement variant="h5" {...props} />;
}

export function H6Element(props: PlateElementProps) {
  return <HeadingElement variant="h6" {...props} />;
}
