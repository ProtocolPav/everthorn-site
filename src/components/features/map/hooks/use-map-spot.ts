import React from "react";
import { useOL } from "rlayers";

import { MAP_ZOOM } from "@/components/features/map/lib/projections.ts";

export interface MapSpot {
    /** Minecraft `[x, z]`. */
    center: number[];
    zoom: number;
}

/** Where the map is looking. Updates once it stops moving. */
export function useMapSpot(): MapSpot {
    const { map } = useOL();
    const read = React.useCallback((): MapSpot => {
        const view = map.getView();
        return { center: view.getCenter() ?? [0, 0], zoom: view.getZoom() ?? MAP_ZOOM.default };
    }, [map]);
    const [spot, setSpot] = React.useState(read);

    React.useEffect(() => {
        const update = () => setSpot(read());
        map.on("moveend", update);
        return () => map.un("moveend", update);
    }, [map, read]);

    return spot;
}
