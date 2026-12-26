'use client';

import * as React from 'react';

import type { PlateElementProps } from 'platejs/react';

import { ImagePlugin, useMediaState } from '@platejs/media/react';
import { ResizableProvider, useResizableValue } from '@platejs/resizable';
import { PlateElement, withHOC } from 'platejs/react';

import type { WikiImageElement } from '@/components/editor/picture-position';

import { PictureViewer } from '@/components/common/picture-viewer';
import { cn } from '@/lib/utils';

import { Caption, CaptionTextarea, captionText } from './caption';
import { MediaPositionButtons } from './media-position-buttons';
import { MediaToolbar } from './media-toolbar';
import {
  mediaResizeHandleVariants,
  Resizable,
  ResizeHandle,
} from './resize-handle';

export const ImageElement = withHOC(
  ResizableProvider,
  function ImageElement(props: PlateElementProps<WikiImageElement>) {
    const { element } = props;
    const { float } = element;
    const { align = 'center', focused, readOnly, selected } = useMediaState();
    const width = useResizableValue('width');
    const [isOpen, setIsOpen] = React.useState(false);
    const caption = captionText(element);

    const image = (
      <img
        src={element.url}
        alt={caption}
        draggable={false}
        className={cn(
          'block w-full rounded-sm',
          focused && selected && 'ring-2 ring-ring ring-offset-2 ring-offset-background'
        )}
      />
    );

    return (
      <MediaToolbar plugin={ImagePlugin} actions={<MediaPositionButtons element={element} />}>
        <PlateElement
          {...props}
          attributes={{ ...props.attributes, 'data-float': float }}
          className={cn(
            'py-2.5',
            // The text's own box lies over it, so it has to be on top to be clicked. On phones there
            // is no room beside it, and it goes above the text.
            float && 'z-10 max-w-[60%] py-1.5 max-sm:w-full! max-sm:max-w-none',
            float === 'left' && 'sm:float-left sm:clear-left sm:mr-5',
            float === 'right' && 'sm:float-right sm:clear-right sm:ml-5'
          )}
          style={float ? { width } : undefined}
        >
          <figure className="group relative m-0" contentEditable={false}>
            <Resizable
              align={align}
              // The block around it has the width then.
              className={cn(float && 'w-full! max-w-full!')}
              options={{
                // A picture in the middle grows on both sides.
                align: float ?? align,
                maxWidth: float ? 440 : '100%',
                readOnly,
              }}
            >
              <ResizeHandle
                className={cn(
                  mediaResizeHandleVariants({ direction: 'left' }),
                  float === 'left' && 'hidden',
                  float && 'max-sm:hidden'
                )}
                options={{ direction: 'left' }}
              />
              {readOnly ? (
                <button
                  type="button"
                  aria-label={caption ? `Open picture: ${caption}` : 'Open picture'}
                  className="block w-full cursor-zoom-in rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  onClick={() => setIsOpen(true)}
                >
                  {image}
                </button>
              ) : (
                image
              )}
              <ResizeHandle
                className={cn(
                  mediaResizeHandleVariants({ direction: 'right' }),
                  float === 'right' && 'hidden',
                  float && 'max-sm:hidden'
                )}
                options={{ direction: 'right' }}
              />
            </Resizable>

            <Caption style={{ width: float ? '100%' : width }} align={align}>
              <CaptionTextarea
                readOnly={readOnly}
                onFocus={(e) => {
                  e.preventDefault();
                }}
                placeholder="Write a caption..."
              />
            </Caption>
          </figure>

          {readOnly && (
            <PictureViewer
              pictures={[element.url]}
              start={isOpen ? 0 : null}
              caption={caption}
              onClose={() => setIsOpen(false)}
            />
          )}
          {props.children}
        </PlateElement>
      </MediaToolbar>
    );
  }
);
