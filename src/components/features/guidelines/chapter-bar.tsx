import * as React from "react";
import { CaretDownIcon } from "@phosphor-icons/react";

import { ExpandingPanel } from "@/components/common/expanding-panel.tsx";
import { useExpandingBar } from "@/hooks/use-expanding-bar.ts";
import { cn } from "@/lib/utils.ts";
import { CHAPTERS } from "./config/chapters";
import { useReadingPosition } from "./hooks/use-reading-position";
import { ReaderHead } from "./reader-head";
import { Road } from "./road";
import { Trail } from "./trail";

/** The road for phones and tablets: one bar that says which chapter this is, and grows into the whole road. */
export function ChapterBar({ className }: { className?: string }) {
    const panelId = React.useId();
    const { openId, close, barProps, triggerProps } = useExpandingBar<"chapters">();
    const current = useReadingPosition();

    return (
        <div
            data-slot="chapter-bar"
            className={cn(
                "sticky top-[calc(var(--navbar-height)+0.5rem)] z-20 h-12",
                // Covers what scrolls by behind the bar, and lets it fade in below it
                "before:pointer-events-none before:absolute before:-inset-x-1 before:-top-2 before:-bottom-4 before:bg-linear-to-b before:from-background before:from-80% before:to-transparent",
                className,
            )}
        >
            <nav
                {...barProps}
                aria-label="Chapters"
                className="absolute inset-x-0 top-0 overflow-hidden rounded-xl border border-foreground/15 bg-background shadow-lg"
            >
                <button
                    type="button"
                    {...triggerProps("chapters")}
                    aria-controls={panelId}
                    className="flex h-11.5 w-full cursor-pointer items-center gap-3 px-3 text-left text-[15px] outline-none focus-visible:ring-2 focus-visible:ring-foreground/70 focus-visible:ring-inset"
                >
                    <ReaderHead size={24} />
                    <span className="min-w-0 flex-1 truncate">{CHAPTERS.find(({ id }) => id === current)?.label}</span>
                    <CaretDownIcon
                        weight="bold"
                        className={cn("size-4 text-muted-foreground transition-transform duration-300 motion-reduce:transition-none", openId && "rotate-180")}
                    />
                    <span className="sr-only">Show all chapters</span>
                </button>
                {/* No head on this road: it's in the bar already */}
                <ExpandingPanel id={panelId} openId={openId}>
                    {() => <Road onJump={close} hasReader={false} className="mx-3 [--road-height:clamp(15rem,calc(100dvh-9.5rem),23rem)]" />}
                </ExpandingPanel>
                <Trail className={cn("absolute inset-x-0 bottom-0 transition-opacity duration-200", openId && "opacity-0")} />
            </nav>
        </div>
    );
}
