import type * as React from "react";
import { createLink } from "@tanstack/react-router";

import { cn } from "@/lib/utils";

function RainbowAnchor({ className, children, ...props }: React.ComponentProps<"a">) {
    return (
        <a
            data-slot="rainbow-link"
            className={cn(
                "group/rainbow block h-10 shrink-0 rounded-lg bg-[linear-gradient(90deg,var(--rainbow))] p-[1.5px] text-[15px] whitespace-nowrap outline-none transition-[scale] duration-150",
                "active:scale-95 focus-visible:ring-2 focus-visible:ring-foreground/70 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                className,
            )}
            {...props}
        >
            <span className="flex h-full items-center justify-center gap-2 rounded-[calc(var(--radius)-1.5px)] bg-background px-4 transition-colors duration-200 group-hover/rainbow:bg-transparent group-hover/rainbow:text-black">
                {children}
            </span>
        </a>
    );
}

/** The one thing to do next, edged in Everthorn's rainbow, which fills it on hover. At most one in the header and one in the footer. */
export const RainbowLink = createLink(RainbowAnchor);
