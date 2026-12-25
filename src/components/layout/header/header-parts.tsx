import { Link } from "@tanstack/react-router";

import { cn } from "@/lib/utils";

/** Login, Admin and the phone menu's links to other sites: quiet, so Join stands out. */
export const HEADER_BUTTON =
    "h-10 rounded-lg bg-foreground/12 px-3.5 text-[15px] font-normal text-foreground hover:bg-foreground/20 active:scale-95 dark:hover:bg-foreground/20";

/**
 * The bar's glass. A layer of its own, because a blur on the bar itself would become the frame for
 * everything inside it.
 */
export function BarGlass({ docked, solid, className }: { docked: boolean; solid: boolean; className?: string }) {
    return (
        <div
            data-slot="bar-glass"
            className={cn(
                "pointer-events-none absolute inset-0 -z-10 rounded-[inherit] border backdrop-blur-md backdrop-saturate-125 transition-[background-color,border-color,box-shadow] duration-250",
                docked ? "border-x-transparent border-t-transparent border-b-foreground/10" : "border-foreground/18",
                solid ? "bg-background/90" : docked ? "bg-background/80" : "bg-background/55",
                className,
            )}
        />
    );
}

export function HomeLink({ onClick }: { onClick: () => void }) {
    return (
        <Link
            to="/"
            onClick={onClick}
            aria-label="Everthorn home page"
            className="grid size-11 shrink-0 place-items-center rounded-lg outline-none transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-108 hover:-rotate-6 active:scale-92 focus-visible:ring-2 focus-visible:ring-foreground/70 motion-reduce:transition-none"
        >
            <img src="https://cdn.everthorn.net/img/everthorn-logo-2026.png" alt="" className="size-8" />
        </Link>
    );
}
