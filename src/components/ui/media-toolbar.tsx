'use client';

import * as React from 'react';

import type { WithRequiredKey } from 'platejs';

import {
  FloatingMedia as FloatingMediaPrimitive,
  FloatingMediaStore,
  useFloatingMediaValue,
} from '@platejs/media/react';
import { cva } from 'class-variance-authority';
import { Link, Trash2Icon } from 'lucide-react';
import {
  useEditorRef,
  useEditorSelector,
  useElement,
  useFocusedLast,
  useReadOnly,
  useRemoveNodeButton,
  useSelected,
} from 'platejs/react';

import { Button, buttonVariants } from '@/components/ui/button';
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
} from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';

import { CaptionButton } from './caption';

const inputVariants = cva(
  'flex h-[28px] w-full rounded-md border-none bg-transparent px-1.5 py-1 text-base placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-transparent md:text-sm'
);

export function MediaToolbar({
  actions,
  children,
  hasCaption = true,
  plugin,
}: {
  /** What only this kind of block can do. */
  actions?: React.ReactNode;
  children: React.ReactNode;
  hasCaption?: boolean;
  /** Leave it out when the block isn't one link. */
  plugin?: WithRequiredKey;
}) {
  const readOnly = useReadOnly();
  const selected = useSelected();
  const isFocusedLast = useFocusedLast();
  const selectionCollapsed = useEditorSelector(
    (editor) => !editor.api.isExpanded(),
    []
  );
  const open =
    isFocusedLast &&
    !readOnly &&
    selected &&
    selectionCollapsed;
  const isEditing = useFloatingMediaValue('isEditing');

  React.useEffect(() => {
    if (!open && isEditing) {
      FloatingMediaStore.set('isEditing', false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const editor = useEditorRef();
  const element = useElement();
  const block = editor.api.toDOMNode(element);
  const anchor = React.useRef<{
    contextElement?: Element;
    getBoundingClientRect: () => DOMRect;
  }>({ getBoundingClientRect: () => new DOMRect() });
  // So the toolbar moves along when the block grows.
  anchor.current.contextElement = block ?? undefined;
  anchor.current.getBoundingClientRect = () =>
    block?.getBoundingClientRect() ?? new DOMRect();
  const { props: buttonProps } = useRemoveNodeButton({ element });

  return (
    <Popover open={open} modal={false}>
      {/* Not around the block, because text can't go around it then. */}
      <PopoverAnchor virtualRef={anchor} />
      {children}

      <PopoverContent
        // On a phone the buttons go on a second line when they don't fit.
        className="w-auto max-w-[calc(100vw-1rem)] p-1"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        {isEditing && plugin ? (
          <div className="flex w-[330px] flex-col">
            <div className="flex items-center">
              <div className="flex items-center pr-1 pl-2 text-muted-foreground">
                <Link className="size-4" />
              </div>

              <FloatingMediaPrimitive.UrlInput
                className={inputVariants()}
                placeholder="Paste another link"
                options={{ plugin }}
              />
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center">
            {actions && (
              <>
                {actions}
                <Separator orientation="vertical" className="mx-1 h-6" />
              </>
            )}

            {plugin && (
              <FloatingMediaPrimitive.EditButton
                className={buttonVariants({ size: 'sm', variant: 'ghost' })}
              >
                Edit link
              </FloatingMediaPrimitive.EditButton>
            )}

            {hasCaption && (
              <>
                <CaptionButton size="sm" variant="ghost">
                  Caption
                </CaptionButton>
                <Separator orientation="vertical" className="mx-1 h-6" />
              </>
            )}

            <Button size="sm" variant="ghost" aria-label="Remove" {...buttonProps}>
              <Trash2Icon />
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
