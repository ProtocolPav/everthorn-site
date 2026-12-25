import { cn } from "@/lib/utils";

/** A green dot that something is on now. It pulses a few times when it appears, then stays still. */
export function LiveDot({ className }: { className?: string }) {
    return (
        <span data-slot="live-dot" className={cn("relative block size-2 shrink-0 rounded-full bg-emerald-500 dark:bg-emerald-400", className)}>
            <span className="absolute inset-0 animate-ping rounded-full bg-inherit opacity-0 [animation-duration:2.4s] [animation-iteration-count:3] motion-reduce:hidden" />
        </span>
    );
}
