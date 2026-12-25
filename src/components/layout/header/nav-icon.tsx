import type * as React from "react";

import { cn } from "@/lib/utils";

/**
 * A Phosphor icon in outline that fills in when the thing around it is pointed at or active. Put `group/nav` on that
 * thing, and `data-status="active"` while it is active (router links set that themselves).
 */
export function NavIcon({ icon: Icon, className }: { icon: React.ElementType; className?: string }) {
    return (
        <span data-slot="nav-icon" aria-hidden className={cn("grid size-5 shrink-0 *:col-start-1 *:row-start-1 *:size-full", className)}>
            <Icon className="transition-opacity duration-150 group-hover/nav:opacity-0 group-data-[status=active]/nav:opacity-0" />
            <Icon
                weight="fill"
                className="scale-75 opacity-0 transition-[opacity,scale] duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover/nav:scale-100 group-hover/nav:opacity-100 group-data-[status=active]/nav:scale-100 group-data-[status=active]/nav:opacity-100 motion-reduce:transition-none"
            />
        </span>
    );
}
