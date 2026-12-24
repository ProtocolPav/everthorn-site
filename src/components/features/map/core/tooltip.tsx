import React from "react";

import { cn } from "@/lib/utils.ts";
import { MapOverlay } from "@/components/features/map/core/map-overlay.tsx";
import type { MapOverlayProps } from "@/components/features/map/core/map-overlay.tsx";

interface MapTooltipProps extends Pick<MapOverlayProps, "position" | "follow"> {
    /** The marker's id. */
    id: string;
    /** Which names go first where there isn't room for all (see `LabelRoom`). Lower wins. */
    priority: number;
    /** Show the name on top of its neighbours, for the marker being pointed at. */
    hovered: boolean;
    /** Show the name even where there's no room. */
    permanent?: boolean;
    /** Steps back while other pins are pointed out, or is away while its own pin comes or goes. */
    state?: "dimmed" | "away";
    children: React.ReactNode;
    /** Which side of the label touches the marker point. Defaults to `"center-right"` (label on the left). */
    positioning?: MapOverlayProps["positioning"];
    /** Pixel offset `[x, y]`. Defaults to `[-3, -9]`. */
    offset?: [number, number];
    className?: string;
}

/** A marker's name. Shows when there's room for it or its marker is hovered. Never captures pointer events. */
function MapTooltip({
    id,
    priority,
    hovered,
    permanent = false,
    state,
    children,
    position,
    follow,
    positioning = "center-right",
    offset = [-3, -9],
    className,
}: MapTooltipProps) {
    return (
        <MapOverlay
            position={position}
            follow={follow}
            positioning={positioning}
            offset={offset}
            className="map-tooltip pointer-events-none"
        >
            <div
                data-slot="map-tooltip"
                data-label-id={id}
                data-label-priority={priority}
                data-hovered={hovered}
                data-permanent={permanent}
                data-state={state}
                className={cn(
                    "bg-background/70 rounded-sm text-foreground text-xs font-minecraft-seven py-1 px-1.5 whitespace-nowrap shadow-[0_1px_3px_rgba(0,0,0,0.4)] leading-none select-none opacity-0 transition-[opacity,translate] duration-200 data-[hovered=true]:opacity-100 data-[permanent=true]:opacity-100 data-[shown=true]:opacity-100 data-[state=dimmed]:data-[shown=true]:opacity-30 data-[state=away]:opacity-0! motion-reduce:transition-none",
                    className,
                )}
            >
                {children}
            </div>
        </MapOverlay>
    );
}

export { MapTooltip };
export type { MapTooltipProps };
