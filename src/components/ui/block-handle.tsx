'use client';

import * as React from 'react';

import type { TElement } from 'platejs';

import { DotsSixVerticalIcon } from '@phosphor-icons/react';
import { useEditorReadOnly, useEditorRef } from 'platejs/react';

import { placesOf, sideOf } from '@/components/editor/beside-text';
import { groupSize } from '@/components/editor/block-moves';
import { type DropPlace, dropPlace, roomAt, textEdges } from '@/components/editor/drop-place';
import { moveBlock, placeBlock } from '@/components/editor/move-blocks';
import { DropdownMenu, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

import { BlockMenuContent } from './block-menu';

const HANDLE_HEIGHT = 24;
/** How far the mouse has to go before a press on the handle is a drag. */
const DRAG_DISTANCE = 4;
/** How close to the top and bottom of the screen a drag scrolls the page. The bars at the top take up room. */
const SCROLL_EDGE = { top: 190, bottom: 80 };
const SCROLL_SPEED = 14;

interface Target {
  block: TElement;
  left: number;
  top: number;
  /** On top of a block that has text beside it, instead of in the margin. */
  isInside: boolean;
}

interface Press {
  index: number;
  /** What the mouse is on. */
  element: HTMLElement;
  event: Pick<PointerEvent, 'clientX' | 'clientY' | 'pointerId'>;
  /** When it turns out not to be a drag. */
  onClick?: () => void;
}

/**
 * The handle beside the block under the mouse, to drag it or open its menu. There is only one, which
 * follows the mouse, so blocks need nothing around them and look the same as for readers. Pictures
 * and what has `data-drag-block` can be dragged without it too.
 */
export function BlockHandle() {
  const editor = useEditorRef();
  // The handle is outside the text, where `useReadOnly` doesn't work.
  const readOnly = useEditorReadOnly();
  const handle = React.useRef<HTMLButtonElement>(null);
  const anchor = React.useRef<HTMLDivElement>(null);
  const [target, setTarget] = React.useState<Target | null>(null);
  const [isMenuOpen, setIsMenuOpen] = React.useState(false);
  const [drop, setDrop] = React.useState<DropPlace | null>(null);
  const isBusy = isMenuOpen || drop !== null;

  React.useEffect(() => {
    const container = anchor.current?.parentElement;
    if (!container || readOnly || isBusy) return;

    const find = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || event.buttons !== 0) return;
      if (handle.current?.contains(event.target as Node)) return;
      const page = editor.api.toDOMNode(editor)!;
      const textLeft = textEdges(page).left;
      // In the margin it's about the block beside it.
      const element = document.elementFromPoint(Math.max(event.clientX, textLeft + 2), event.clientY);
      const node = element?.closest('[data-slate-node="element"]');
      if (!node || !page.contains(node)) return;
      const inner = editor.api.toSlateNode(node);
      const index = inner && editor.api.findPath(inner)?.[0];
      const block = index === undefined ? undefined : editor.children[index];
      if (!block) return;

      const box = editor.api.toDOMNode(block)!.getBoundingClientRect();
      const frame = container.getBoundingClientRect();
      const isInside = !!sideOf(block) && box.left > textLeft + 40;
      const line = editor.api.isVoid(block)
        ? null
        : editor.api.toDOMNode(block)!.querySelector('[data-slate-leaf]')?.getClientRects()[0];
      const top = line ? line.top + (line.height - HANDLE_HEIGHT) / 2 : box.top + 12;
      setTarget({
        block,
        isInside,
        // Right beside its text, so the mouse doesn't have to cross a picture to get there.
        left: (isInside ? box.left + 8 : (sideOf(block) ? textLeft - 2 : roomAt(page, top + HANDLE_HEIGHT / 2).left) - 20) - frame.left,
        top: top - frame.top,
      });
    };
    const hide = () => setTarget(null);

    container.addEventListener('pointermove', find);
    container.addEventListener('pointerleave', hide);
    // It would be in the way of the text.
    container.addEventListener('keydown', hide);
    return () => {
      container.removeEventListener('pointermove', find);
      container.removeEventListener('pointerleave', hide);
      container.removeEventListener('keydown', hide);
    };
  }, [editor, readOnly, isBusy]);

  const startDrag = ({ index: from, element, event, onClick }: Press) => {
    const block = editor.api.toDOMNode(editor.children[from])!;
    const box = block.getBoundingClientRect();
    const start = { x: event.clientX, y: event.clientY };
    const inBlock = { x: start.x - box.left, y: start.y - box.top };
    const mouse = { ...start };
    const dragged = editor.children
      .slice(from, from + groupSize(editor.children, from))
      .map((node) => editor.api.toDOMNode(node)!);
    let isDragging = false;
    let place: DropPlace | null = null;
    let selection: ReturnType<typeof editor.api.rangeRef> | null = null;
    let frame = 0;

    const update = () => {
      place = dropPlace(editor, from, mouse, inBlock);
      setDrop(place);
    };
    // Also while the mouse is still, to keep scrolling near an edge.
    const step = () => {
      // Not when the drag only began near an edge.
      if (mouse.y < Math.min(SCROLL_EDGE.top, start.y - DRAG_DISTANCE)) window.scrollBy(0, -SCROLL_SPEED);
      else if (mouse.y > Math.max(window.innerHeight - SCROLL_EDGE.bottom, start.y + DRAG_DISTANCE)) window.scrollBy(0, SCROLL_SPEED);
      update();
      frame = requestAnimationFrame(step);
    };
    const move = (next: PointerEvent) => {
      mouse.x = next.clientX;
      mouse.y = next.clientY;
      if (isDragging) return update();
      if (Math.hypot(mouse.x - start.x, mouse.y - start.y) < DRAG_DISTANCE) return;
      isDragging = true;
      element.setPointerCapture(event.pointerId);
      // The toolbar of a selected block would be in the way.
      if (editor.selection) selection = editor.api.rangeRef(editor.selection);
      editor.tf.deselect();
      for (const node of dragged) node.style.opacity = '0.4';
      step();
    };
    const finish = (isDropped: boolean) => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', cancel);
      window.removeEventListener('keydown', escape, true);
      document.removeEventListener('selectstart', prevent);
      for (const node of dragged) node.style.opacity = '';
      setDrop(null);
      if (!isDragging) {
        if (isDropped) onClick?.();
        return;
      }
      // The release of a drag is not a click on the picture.
      window.addEventListener('click', stop, { capture: true, once: true });
      setTimeout(() => window.removeEventListener('click', stop, true));
      setTarget(null);
      if (isDropped && place) {
        const { before, position } = place;
        editor.tf.withoutNormalizing(() => {
          if (position) placeBlock(editor, [from], position);
          moveBlock(editor, from, before);
        });
      }
      const selected = selection?.unref();
      if (selected) editor.tf.select(selected);
    };
    const release = () => {
      // The page may have scrolled since the last move.
      if (isDragging) update();
      finish(true);
    };
    const cancel = () => finish(false);
    const prevent = (other: Event) => other.preventDefault();
    const stop = (click: Event) => {
      click.preventDefault();
      click.stopPropagation();
    };
    const escape = (key: KeyboardEvent) => {
      if (key.key !== 'Escape' || !isDragging) return;
      key.stopPropagation();
      cancel();
    };

    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', cancel);
    window.addEventListener('keydown', escape, true);
    // Or dragging a picture selects the text it passes.
    document.addEventListener('selectstart', prevent);
  };

  const onPressPicture = React.useEffectEvent((event: PointerEvent) => {
    // Fingers scroll the page. For them it's in the menu of the toolbar.
    if (event.pointerType !== 'mouse' || event.button !== 0 || !(event.target instanceof HTMLElement)) return;
    if (!event.target.closest('img, [data-drag-block]')) return;
    const node = event.target.closest('[data-slate-node="element"]');
    const block = node && editor.api.toSlateNode(node);
    const index = block ? editor.children.indexOf(block as TElement) : -1;
    if (index !== -1 && placesOf(editor.children[index])) startDrag({ index, element: event.target, event });
  });

  React.useEffect(() => {
    const container = anchor.current?.parentElement;
    if (!container || readOnly) return;
    const press = (event: PointerEvent) => onPressPicture(event);
    container.addEventListener('pointerdown', press);
    return () => container.removeEventListener('pointerdown', press);
  }, [readOnly]);

  if (readOnly) return null;

  const index = target ? editor.children.indexOf(target.block) : -1;

  return (
    <div ref={anchor} data-slot="block-handle" contentEditable={false} className="contents select-none">
      {target && index !== -1 && (
        <DropdownMenu
          open={isMenuOpen}
          onOpenChange={(open) => {
            setIsMenuOpen(open);
            if (!open) setTarget(null);
          }}
          modal={false}
        >
          <DropdownMenuTrigger asChild>
            <button
              ref={handle}
              type="button"
              // The toolbar and the shortcuts do the same for the keyboard.
              tabIndex={-1}
              aria-label="Drag to move, click for more"
              title="Drag to move, click for more"
              onPointerDown={(event) => {
                // The menu opens on release instead, when it wasn't a drag.
                event.preventDefault();
                if (event.button !== 0) return;
                startDrag({ index, element: event.currentTarget, event, onClick: () => setIsMenuOpen(true) });
              }}
              style={{ left: target.left, top: target.top }}
              className={cn(
                'absolute z-30 flex h-6 w-5 cursor-grab touch-none items-center justify-center rounded-sm text-muted-foreground hover:bg-accent hover:text-foreground active:cursor-grabbing',
                target.isInside && 'border bg-background shadow-sm'
              )}
            >
              <DotsSixVerticalIcon weight="bold" className="size-4" />
            </button>
          </DropdownMenuTrigger>
          <BlockMenuContent index={index} onCloseAutoFocus={(event) => event.preventDefault()} />
        </DropdownMenu>
      )}
      {drop && (
        <div
          data-slot="drop-place"
          // On the screen and not in the page, which would cut off a picture that goes at the very end.
          style={{ left: drop.mark.left, top: drop.mark.top, width: drop.mark.width, height: drop.mark.height }}
          className={cn(
            'pointer-events-none fixed z-10',
            drop.mark.isLine ? 'rounded-full bg-ring' : 'rounded-md border-2 border-ring bg-ring/15'
          )}
        />
      )}
    </div>
  );
}
