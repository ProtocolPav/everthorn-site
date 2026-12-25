import type * as React from "react";
import { createLink } from "@tanstack/react-router";

import { cn } from "@/lib/utils";
import { NavIcon } from "./nav-icon";

interface MenuLinkAnchorProps extends React.ComponentProps<"a"> {
    icon: React.ElementType;
    /** A category's colour (`tint` in wiki-options.ts), shown as a chip behind the icon. */
    tint?: string;
}

function MenuLinkAnchor({ icon, tint, className, children, ...props }: MenuLinkAnchorProps) {
    return (
        <a
            data-slot="menu-link"
            className={cn(
                "group/nav flex h-12.5 items-center gap-3 rounded-lg px-2 text-[15px] whitespace-nowrap outline-none transition-[background-color,scale] duration-150",
                "hover:bg-foreground/8 active:scale-98 data-[status=active]:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-foreground/70 focus-visible:ring-inset",
                className,
            )}
            {...props}
        >
            <span className={cn("grid size-9 shrink-0 place-items-center rounded-md", tint ?? "text-foreground/75")}>
                <NavIcon icon={icon} />
            </span>
            {children}
        </a>
    );
}

/** One place to go in the header's menus, on the desktop and the phone. */
export const MenuLink = createLink(MenuLinkAnchor);
