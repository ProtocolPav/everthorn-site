'use client';

import * as React from 'react';

import type { TElement } from 'platejs';

import { DotsSixVerticalIcon } from '@phosphor-icons/react';
import { useEditorRef, useReadOnly } from 'platejs/react';

import { groupSize } from '@/components/editor/block-moves';
import { moveBlock } from '@/components/editor/move-blocks';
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

/**
 * The handle beside the block under the mouse, to drag it or open its menu. There is only one, which
 * follows the mouse, so blocks need nothing around them and look the same as for readers.
 */
export function BlockHandle() {
  const editor = useEditorRef();
  const readOnly = useReadOnly();
  const handle = React.useRef<HTMLButtonElement>(null);
  const anchor = React.useRef<HTMLDivElement>(null);
  const [target, setTarget] = React.useState<Target | null>(null);
  const [isMenuOpen, setIsMenuOpen] = React.useState(false);
  const [dropTop, setDropTop] = React.useState<number | null>(null);
  const isBusy = isMenuOpen || dropTop !== null;

  React.useEffect(() => {
    const container = anchor.current?.parentElement;
    if (!container || readOnly || isBusy) return;

    const find = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || event.buttons !== 0) return;
      if (handle.current?.contains(event.target as Node)) return;
      const page = editor.api.toDOMNode(editor)!;
      const style = getComputedStyle(page);
      const textLeft = page.getBoundingClientRect().left + Number.parseFloat(style.paddingLeft);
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
      const isInside = box.left > textLeft + 40;
      const line = editor.api.isVoid(block)
        ? null
        : editor.api.toDOMNode(block)!.querySelector('[data-slate-leaf]')?.getClientRects()[0];
      const top = line ? line.top + (line.height - HANDLE_HEIGHT) / 2 : box.top + 12;
      setTarget({
        block,
        isInside,
        left: (isInside ? box.left + 8 : textLeft - 22) - frame.left,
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

  if (readOnly) return null;

  const index = target ? editor.children.indexOf(target.block) : -1;

  /** The gap between two blocks that is closest to the mouse. */
  const closestGap = (y: number) => {
    const gaps: { before: number; y: number }[] = [];
    let bottom = 0;
    editor.children.forEach((block, i) => {
      const box = editor.api.toDOMNode(block)?.getBoundingClientRect();
      // Folded away, or a picture that text goes around
      if (!box || box.height === 0 || block.float) return;
      gaps.push({ before: i, y: box.top });
      bottom = box.bottom;
    });
    gaps.push({ before: editor.children.length, y: bottom });
    return gaps.reduce((best, gap) => (Math.abs(gap.y - y) < Math.abs(best.y - y) ? gap : best));
  };

  const startDrag = (event: React.PointerEvent<HTMLButtonElement>) => {
    // The menu opens on release instead, when it wasn't a drag.
    event.preventDefault();
    if (event.button !== 0 || index === -1) return;
    const button = event.currentTarget;
    const from = index;
    const start = { x: event.clientX, y: event.clientY };
    const container = anchor.current!.parentElement!;
    const dragged = editor.children
      .slice(from, from + groupSize(editor.children, from))
      .map((block) => editor.api.toDOMNode(block)!);
    let y = start.y;
    let isDragging = false;
    let before = from;
    let frame = 0;

    const step = () => {
      if (y < SCROLL_EDGE.top) window.scrollBy(0, -SCROLL_SPEED);
      else if (y > window.innerHeight - SCROLL_EDGE.bottom) window.scrollBy(0, SCROLL_SPEED);
      const gap = closestGap(y);
      before = gap.before;
      setDropTop(gap.y - container.getBoundingClientRect().top);
      frame = requestAnimationFrame(step);
    };
    const move = (next: PointerEvent) => {
      y = next.clientY;
      if (isDragging || Math.hypot(next.clientX - start.x, y - start.y) < DRAG_DISTANCE) return;
      isDragging = true;
      for (const element of dragged) element.style.opacity = '0.4';
      frame = requestAnimationFrame(step);
    };
    const finish = (isDropped: boolean) => {
      cancelAnimationFrame(frame);
      button.removeEventListener('pointermove', move);
      button.removeEventListener('pointerup', drop);
      button.removeEventListener('pointercancel', cancel);
      window.removeEventListener('keydown', escape, true);
      for (const element of dragged) element.style.opacity = '';
      setDropTop(null);
      if (!isDragging) return isDropped && setIsMenuOpen(true);
      setTarget(null);
      if (isDropped) moveBlock(editor, from, before);
    };
    const drop = () => finish(true);
    const cancel = () => finish(false);
    const escape = (key: KeyboardEvent) => {
      if (key.key !== 'Escape') return;
      key.stopPropagation();
      cancel();
    };

    button.setPointerCapture(event.pointerId);
    button.addEventListener('pointermove', move);
    button.addEventListener('pointerup', drop);
    button.addEventListener('pointercancel', cancel);
    window.addEventListener('keydown', escape, true);
  };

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
              onPointerDown={startDrag}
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
      {dropTop !== null && (
        <div
          style={{ top: dropTop - 1.5 }}
          className="pointer-events-none absolute inset-x-4 z-40 h-[3px] rounded-full bg-ring md:inset-x-6"
        />
      )}
    </div>
  );
}
