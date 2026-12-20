import { PauseIcon, PlayIcon } from "@phosphor-icons/react";

import { cn } from "@/lib/utils.ts";
import { Button } from "@/components/ui/button.tsx";
import { Tag } from "./tag.tsx";
import { toneTint, type Tone } from "./tone.ts";

interface FeedRowProps extends Omit<React.ComponentProps<"div">, "title"> {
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

/** One thing that happened, in a live feed. Repeats within a minute are grouped into one row by the caller. */
function FeedRow({ icon, tone = "grey", title, meta, time, fresh = false, className, ...props }: FeedRowProps) {
    return (
        <div
            data-slot="feed-row"
            data-fresh={fresh || undefined}
            className={cn(
                "flex items-center gap-3 rounded-xl px-2.5 py-2",
                fresh ? "bg-row-live [--surface:var(--row-live)]" : "bg-row [--surface:var(--row)]",
                className,
            )}
            {...props}
        >
            <span
                className={cn(
                    "grid size-7 shrink-0 place-items-center rounded-md [&_svg]:size-3.5",
                    tone === "grey" ? "bg-muted text-foreground" : toneTint[tone],
                )}
            >
                {icon}
            </span>
            <div className="min-w-0 flex-1">
                <p className="truncate text-sm leading-5 [&_b]:font-bold">{title}</p>
                {meta && <p className="truncate text-xs leading-4 font-light text-muted-foreground">{meta}</p>}
            </div>
            <span className="flex shrink-0 items-center gap-1.5 text-xs font-light text-muted-foreground tabular-nums">
                {fresh && <span aria-label="New" className="size-1.5 rounded-full bg-green-500" />}
                {time}
            </span>
        </div>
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
            <span className="h-px flex-1 bg-border" />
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
