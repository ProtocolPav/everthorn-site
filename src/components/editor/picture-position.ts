import type { TImageElement } from 'platejs';

export type PicturePosition = 'full' | 'left' | 'middle' | 'right';

/** A picture in the text. `float` is ours: Plate's own `align` never lets text go around it. */
export interface WikiImageElement extends TImageElement {
  float?: 'left' | 'right';
}

/** The widest a picture can be to leave enough room for the text beside it. */
const FLOAT_MAX_WIDTH = 400;
const FLOAT_WIDTH = 300;
const MIDDLE_WIDTH = 440;

export function picturePosition({ float, width }: WikiImageElement): PicturePosition {
  if (float) return float;
  return !width || width === '100%' ? 'full' : 'middle';
}

/** What changes on a picture when it gets another position. It keeps its width where that fits. */
export function positionProps(
  element: WikiImageElement,
  position: PicturePosition
): { set: Partial<WikiImageElement>; unset: string[] } {
  const width = typeof element.width === 'number' ? element.width : undefined;

  if (position === 'full') return { set: {}, unset: ['float', 'align', 'width'] };
  if (position === 'middle') return { set: { width: width ?? MIDDLE_WIDTH }, unset: ['float', 'align'] };
  return {
    set: { float: position, width: width && width <= FLOAT_MAX_WIDTH ? width : FLOAT_WIDTH },
    unset: ['align'],
  };
}
