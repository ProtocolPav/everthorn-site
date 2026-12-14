import { useMemo } from "react";
import { RLayerTile } from "rlayers";

import { createTileGrid, minecraftViewProjection, tileGrid } from "@/lib/map-projections.ts";

function buildTileUrl(layer: string): string {
    // Tiles go through the /api/geode proxy route. In dev, use the production proxy.
    const base = import.meta.env.DEV ? "https://everthorn.net/api/geode" : "/api/geode";
    return `${base}/maps/${layer}/{z}/{x}/{y}`;
}

interface WorldTileLayerProps {
    layer: string;
    /** Highest tile zoom to request from Geode. Defaults to `MAP_ZOOM.maxNative`. */
    maxNativeZoom?: number;
}

function WorldTileLayer({ layer, maxNativeZoom }: WorldTileLayerProps) {
    const grid = useMemo(
        () => (maxNativeZoom === undefined ? tileGrid : createTileGrid(maxNativeZoom)),
        [maxNativeZoom],
    );

    return (
        <RLayerTile
            // Re-mount on layer or tile-grid change so old tiles never flash under the new ones
            key={`${layer}:${maxNativeZoom ?? "default"}`}
            url={buildTileUrl(layer)}
            tileGrid={grid}
            projection={minecraftViewProjection}
            // Crisp block pixels when upscaling past the native tile zoom
            noIterpolation={true}
        />
    );
}

export { WorldTileLayer };
