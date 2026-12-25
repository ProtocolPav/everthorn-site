import { Link } from "@tanstack/react-router";

import { cn } from "@/lib/utils";

/** The way in for visitors: the one thing in the header in Everthorn's rainbow, which fills it on hover. */
export function JoinLink({ className, onClick }: { className?: string; onClick?: () => void }) {
    return (
        <Link
            to="/apply"
            onClick={onClick}
            data-slot="join-link"
            className={cn(
                "group/join block h-10 shrink-0 rounded-lg bg-[linear-gradient(90deg,var(--rainbow))] p-[1.5px] text-[15px] whitespace-nowrap outline-none transition-[scale] duration-150",
                "animate-in fade-in-0 active:scale-95 focus-visible:ring-2 focus-visible:ring-foreground/70 focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:animate-none",
                className,
            )}
        >
            <span className="grid h-full place-items-center rounded-[calc(var(--radius)-1.5px)] bg-background px-4 transition-colors duration-200 group-hover/join:bg-transparent group-hover/join:text-black">
                Join Everthorn
            </span>
        </Link>
    );
}
