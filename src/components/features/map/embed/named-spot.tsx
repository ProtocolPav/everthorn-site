import React from "react";
import { Point } from "ol/geom";
import { Circle, Fill, Stroke, Style } from "ol/style";
import { RFeature, RLayerVector } from "rlayers";

import { LABEL_PRIORITY, MAP_LAYER_Z } from "@/components/features/map/core/layer-order.ts";
import { MapTooltip } from "@/components/features/map/core/tooltip.tsx";

/** Around the foot of the pin, to find it between the others. */
const RING = new Style({
    image: new Circle({ radius: 11, fill: new Fill({ color: "rgba(255, 255, 255, 0.25)" }), stroke: new Stroke({ color: "#fafafa", width: 2.5 }) }),
});

interface NamedSpotProps {
    x: number;
    z: number;
    name: string;
    /** Its pin. Without one it's only a ring. Keep it the same while nothing changes. */
    pin?: Style;
}

/** What a map in a page is about, with a ring around it and its name. Never in a group. */
export function NamedSpot({ x, z, name, pin }: NamedSpotProps) {
    const point = React.useMemo(() => new Point([x, z]), [x, z]);
    const style = React.useMemo(() => (pin ? [RING, pin] : RING), [pin]);
    return (
        <RLayerVector zIndex={MAP_LAYER_Z.quests}>
            <RFeature geometry={point} style={style} />
            <MapTooltip id="this-spot" priority={LABEL_PRIORITY.players} hovered position={[x, z]} positioning="top-center" offset={[0, 16]}>
                {name}
            </MapTooltip>
        </RLayerVector>
    );
}
