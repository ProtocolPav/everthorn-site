import type * as React from "react";
import { createLink } from "@tanstack/react-router";

import { cn } from "@/lib/utils";

interface FooterAnchorProps extends React.ComponentProps<"a"> {
    icon: React.ReactNode;
}

function FooterAnchor({ icon, className, children, ...props }: FooterAnchorProps) {
    return (
        <a
            data-slot="footer-link"
            data-keep-clear="text"
            className={cn(
                "group/link inline-flex min-h-11.5 items-center rounded-sm text-[19px] text-foreground/85 outline-none transition-[color,translate] duration-150 md:min-h-10.5",
                "hover:text-foreground focus-visible:text-foreground focus-visible:ring-2 focus-visible:ring-foreground/70 active:translate-x-0.75",
                className,
            )}
            {...props}
        >
            {/* Takes no room at rest, and pushes the word aside as it arrives. Fingers don't hover, so they always see it */}
            <span
                aria-hidden
                className={cn(
                    "w-0 shrink-0 scale-50 -rotate-25 opacity-0 transition-[width,opacity,scale,rotate] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] *:size-5 motion-reduce:transition-none",
                    "group-hover/link:w-7.5 group-hover/link:scale-100 group-hover/link:rotate-0 group-hover/link:opacity-100",
                    "group-focus-visible/link:w-7.5 group-focus-visible/link:scale-100 group-focus-visible/link:rotate-0 group-focus-visible/link:opacity-100",
                    "[@media(hover:none)]:w-7.5 [@media(hover:none)]:scale-100 [@media(hover:none)]:rotate-0 [@media(hover:none)]:opacity-75",
                )}
            >
                {icon}
            </span>
            {children}
        </a>
    );
}

/** One place to go in the footer. */
export const FooterLink = createLink(FooterAnchor);
