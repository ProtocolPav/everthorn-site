import * as React from "react";
import { CaretDownIcon } from "@phosphor-icons/react";

import { ExpandingPanel } from "@/components/common/expanding-panel.tsx";
import { useExpandingBar } from "@/hooks/use-expanding-bar.ts";
import { cn } from "@/lib/utils.ts";
import { CHAPTERS } from "./config/chapters";
import { useReadingPosition } from "./hooks/use-reading-position";
import { JumpLink } from "./jump-link";
import { ReaderHead } from "./reader-head";

/** The road for phones and tablets: one bar that says which chapter this is, and grows into the list of them. */
export function ChapterBar({ className }: { className?: string }) {
    const panelId = React.useId();
    const roadRef = React.useRef<HTMLDivElement>(null);
    const { openId, close, barProps, triggerProps } = useExpandingBar<"chapters">();
    const current = useReadingPosition((position) => {
        if (roadRef.current) roadRef.current.style.scale = `${position / CHAPTERS.length} 1`;
    });

    return (
        <div
            data-slot="chapter-bar"
            className={cn(
                "sticky top-[calc(var(--navbar-height)+0.5rem)] z-20 h-12",
                // Covers what scrolls by between the header and the bar
                "before:absolute before:inset-x-0 before:-top-2 before:h-5 before:bg-background",
                className,
            )}
        >
            <nav
                {...barProps}
                aria-label="Chapters"
                className="absolute inset-x-0 top-0 overflow-hidden rounded-xl border border-foreground/15 bg-background/90 shadow-lg backdrop-blur-md"
            >
                <button
                    type="button"
                    {...triggerProps("chapters")}
                    aria-controls={panelId}
                    className="flex h-11.5 w-full cursor-pointer items-center gap-3 px-3 text-left text-[15px] outline-none focus-visible:ring-2 focus-visible:ring-foreground/70 focus-visible:ring-inset"
                >
                    <ReaderHead />
                    <span className="min-w-0 flex-1 truncate">{CHAPTERS.find(({ id }) => id === current)?.label}</span>
                    <CaretDownIcon
                        weight="bold"
                        className={cn("size-4 text-muted-foreground transition-transform duration-300 motion-reduce:transition-none", openId && "rotate-180")}
                    />
                    <span className="sr-only">Show all chapters</span>
                </button>
                <ExpandingPanel id={panelId} openId={openId}>
                    {() => (
                        <ol className="px-1.5 pb-2.5">
                            {CHAPTERS.map(({ id, label }) => (
                                <li key={id}>
                                    <JumpLink
                                        to={id}
                                        onClick={close}
                                        aria-current={id === current ? "location" : undefined}
                                        className="flex h-11 items-center rounded-lg px-3 text-base text-muted-foreground outline-none active:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-foreground/70 focus-visible:ring-inset aria-[current]:bg-foreground/8 aria-[current]:text-foreground"
                                    >
                                        {label}
                                    </JumpLink>
                                </li>
                            ))}
                        </ol>
                    )}
                </ExpandingPanel>
                <div ref={roadRef} aria-hidden className="absolute inset-x-0 bottom-0 h-0.75 origin-left scale-x-0 bg-[#a88d55]" />
            </nav>
        </div>
    );
}
