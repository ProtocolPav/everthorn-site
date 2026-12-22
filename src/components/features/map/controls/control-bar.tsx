import type { ComponentProps } from "react";
import { Link } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { CoordinatesControl } from "./coords-control";
import { LayersControl } from "./layers-control";
import { MapMenuGroup } from "./map-menu";
import { PinsControl } from "./pins-control";

type ControlBarProps = ComponentProps<typeof PinsControl> & ComponentProps<typeof LayersControl>;

export function ControlBar({ layers, update_layers, ...pinsProps }: ControlBarProps) {
    // Sits on top of the map viewport (not inside it), so its clicks, drags and wheel never reach the map
    return (
        <div
            data-slot="map-control-bar"
            className="absolute top-0 left-0 z-10 m-2.5 flex items-center gap-1 rounded-xl border border-white/20 bg-background/60 p-1 shadow-sm backdrop-blur-sm"
        >
            <Button asChild variant="ghost" size="icon" className="rounded-lg hover:bg-white/15 active:scale-95 focus-visible:ring-2 focus-visible:ring-white/70 dark:hover:bg-white/15">
                <Link to="/" aria-label="Back to the Everthorn home page" title="Home">
                    <img src="https://cdn.everthorn.net/img/everthorn-logo-2026.png" alt="" className="size-7" />
                </Link>
            </Button>

            <CoordinatesControl />

            <MapMenuGroup>
                <LayersControl layers={layers} update_layers={update_layers} />
                <PinsControl {...pinsProps} />
            </MapMenuGroup>
        </div>
    );
}
