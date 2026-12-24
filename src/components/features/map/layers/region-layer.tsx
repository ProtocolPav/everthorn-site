import React from "react";
import { RFeature, RLayerVector } from "rlayers";
import { MultiPolygon, Point } from "ol/geom";

import { MAP_LAYER_Z } from "@/components/features/map/core/layer-order.ts";
import { useLandLook } from "@/components/features/map/hooks/use-land-look.ts";
import { regionNameStyle, regionStyle } from "@/components/features/map/lib/land-styles.ts";
import type { RegionNames } from "@/components/features/map/lib/region-names.ts";
import { outlinesOf, toPolygons } from "@/components/features/map/lib/region-shape.ts";
import type { RegionShape } from "@/components/features/map/lib/regions.ts";

/** How far a name reaches from its middle, in px. It's still drawn while its middle is this far off screen. */
const NAME_REACH = 300;

/** Otherwise names only take their new size once a zoom ends. rlayers passes these on, but its types don't list them. */
const REDRAW_WHILE_MOVING = { updateWhileAnimating: true, updateWhileInteracting: true };

interface RegionLayerProps {
    visible: boolean;
    regions: RegionShape[];
    regionNames: RegionNames;
}

/** Regions, with their names across them. */
export const RegionLayer = React.memo(function RegionLayer({ visible, regions, regionNames }: RegionLayerProps) {
    const { ref, look } = useLandLook("regions", visible);
    const drawn = React.useMemo(
        () =>
            regions.map((shape) => ({
                id: shape.region.id,
                border: new MultiPolygon(toPolygons(shape.border)),
                borderStyle: regionStyle(shape, outlinesOf(shape.border), look),
                name: new Point([shape.name.x, shape.name.z]),
                nameStyle: regionNameStyle(shape, look, regionNames),
            })),
        [look, regions, regionNames],
    );

    return (
        <RLayerVector
            ref={ref}
            zIndex={MAP_LAYER_Z.regions}
            renderBuffer={NAME_REACH}
            {...REDRAW_WHILE_MOVING}
        >
            {drawn.map(({ id, border, borderStyle, name, nameStyle }) => (
                <React.Fragment key={id}>
                    <RFeature geometry={border} style={borderStyle} />
                    <RFeature geometry={name} style={nameStyle} />
                </React.Fragment>
            ))}
        </RLayerVector>
    );
});
