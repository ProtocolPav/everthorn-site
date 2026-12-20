import { PauseIcon, PlayIcon } from "@phosphor-icons/react";

import { cn } from "@/lib/utils.ts";
import { Button } from "@/components/ui/button.tsx";
import { Separator } from "@/components/ui/separator.tsx";
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item.tsx";
import { rowClasses, rowMeta } from "./item-row.tsx";
import { Tag } from "./tag.tsx";
import { toneTint, type Tone } from "./tone.ts";

interface FeedRowProps extends Omit<React.ComponentProps<typeof Item>, "title"> {
    icon: React.ReactNode;
    /** Grey for everyday things; red for deaths, violet for quest and script events. */
    tone?: Tone;
    /** The action, e.g. <>Mined <b>Deepslate</b> ×24</>. */
    title: React.ReactNode;
    /** Tool, place or detail, e.g. "Diamond Pickaxe · 1198, 12, -340". */
    meta?: React.ReactNode;
    /** Relative in feeds ("4m"), absolute in logs ("14:03:21"). */
    time: React.ReactNode;
    /** Just arrived: lighter, with a small green dot by the time. */
    fresh?: boolean;
}

/**
 * One thing that happened, in a live feed, on a shadcn Item. Repeats within a
 * minute are grouped into one row by the caller.
 */
function FeedRow({ icon, tone = "grey", title, meta, time, fresh = false, className, ...props }: FeedRowProps) {
    return (
        <Item data-fresh={fresh || undefined} className={cn(rowClasses(fresh), "min-h-0 px-2.5", className)} {...props}>
            <ItemMedia
                className={cn(
                    "size-7 rounded-md [&_svg]:size-3.5",
                    tone === "grey" ? "bg-muted text-foreground" : toneTint[tone],
                )}
            >
                {icon}
            </ItemMedia>
            <ItemContent className="min-w-0 gap-0">
                <ItemTitle className="w-full min-w-0 leading-5 font-normal [&_b]:font-bold">
                    <span className="truncate">{title}</span>
                </ItemTitle>
                {meta && <ItemDescription className={rowMeta}>{meta}</ItemDescription>}
            </ItemContent>
            <ItemActions className="shrink-0 gap-1.5 text-xs font-light text-muted-foreground tabular-nums">
                {fresh && <span aria-label="New" className="size-1.5 rounded-full bg-green-500" />}
                {time}
            </ItemActions>
        </Item>
    );
}

interface SessionDividerProps extends React.ComponentProps<"div"> {
    kind: "joined" | "left";
}

/** Splits a feed into sessions: "Joined · 13:02 · Overworld", "Left · 11:48 · played 2h 10m". */
function SessionDivider({ kind, className, children, ...props }: SessionDividerProps) {
    return (
        <div
            data-slot="session-divider"
            className={cn(
                "flex items-center gap-2 px-1 py-1 text-xs font-light",
                kind === "joined" ? "text-green-500" : "text-muted-foreground",
                className,
            )}
            {...props}
        >
            <span className={cn("size-1.5 shrink-0 rounded-full", kind === "joined" ? "bg-green-500" : "bg-muted-foreground")} />
            <span className="shrink-0">{children}</span>
            <Separator className="flex-1 data-[orientation=horizontal]:w-auto" />
        </div>
    );
}

interface LiveToggleProps {
    paused: boolean;
    onPausedChange: (paused: boolean) => void;
    className?: string;
}

/** The Live tag and a Pause button for data that updates by itself. */
function LiveToggle({ paused, onPausedChange, className }: LiveToggleProps) {
    return (
        <div data-slot="live-toggle" className={cn("flex items-center gap-1", className)}>
            {paused ? <Tag>Paused</Tag> : <Tag tone="green" dot>Live</Tag>}
            <Button variant="ghost" size="sm" className="h-6 px-2 text-xs font-normal" onClick={() => onPausedChange(!paused)}>
                {paused ? <PlayIcon /> : <PauseIcon />}
                {paused ? "Resume" : "Pause"}
            </Button>
        </div>
    );
}

export { FeedRow, LiveToggle, SessionDivider };
export type { FeedRowProps };
