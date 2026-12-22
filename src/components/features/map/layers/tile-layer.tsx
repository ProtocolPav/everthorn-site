import { RLayerTile } from "rlayers";

import { minecraftViewProjection, tileGrid } from "@/components/features/map/lib/projections.ts";
import { tileUrlTemplate } from "@/components/features/map/lib/tiles.ts";

interface WorldTileLayerProps {
    layer: string;
}

function WorldTileLayer({ layer }: WorldTileLayerProps) {
    return (
        <RLayerTile
            // Re-mount on layer change so the old dimension's tiles never flash under the new one
            key={layer}
            url={tileUrlTemplate(layer)}
            tileGrid={tileGrid}
            projection={minecraftViewProjection}
            // Crisp block pixels when upscaling past the native tile zoom
            noIterpolation={true}
        />
    );
}

export { WorldTileLayer };
