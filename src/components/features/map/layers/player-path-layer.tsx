import React from "react";
import { LineString } from "ol/geom";
import { Stroke, Style } from "ol/style";
import { RFeature, RLayerVector } from "rlayers";

import { MAP_LAYER_Z } from "@/components/features/map/core/layer-order.ts";
import { useGlidingPoint } from "@/components/features/map/hooks/use-gliding-point.ts";
import type { PathStretch } from "@/components/features/map/lib/player-path.ts";

/** The path grows during a zoom too. OpenLayers takes these, but rlayers' types leave them out. */
const KEEPS_MOVING = { updateWhileAnimating: true, updateWhileInteracting: true };

function dots(color: string, width: number): Style {
    return new Style({ stroke: new Stroke({ color, width, lineCap: "round", lineDash: [0.1, 9] }) });
}

/** Light dots with a dark edge, to stand out on snow and on water. */
const DOTS = [dots("rgba(0, 0, 0, 0.7)", 7), dots("#fafafa", 4)];

function Stretch({ points }: { points: [number, number][] }) {
    const line = React.useMemo(() => new LineString(points), [points]);
    return <RFeature geometry={line} style={DOTS} />;
}

/** The last step grows along with the player, who is still on the way to their newest position. */
function LastStep({ from, to: [x, z], layer }: { from: [number, number]; to: [number, number]; layer: string }) {
    const player = useGlidingPoint({ x, z, layer, furthest: Infinity, everyFrame: true });
    const [line] = React.useState(() => new LineString([from, player.getCoordinates()]));
    React.useLayoutEffect(() => {
        const grow = () => line.setCoordinates([from, player.getCoordinates()]);
        grow();
        player.on("change", grow);
        return () => player.un("change", grow);
    }, [line, player, from]);
    return <RFeature geometry={line} style={DOTS} />;
}

interface PlayerPathLayerProps {
    path: PathStretch[];
    /** The dimension that can be seen. */
    dimension: string | undefined;
    /** Its layer. */
    layer: string;
}

/** Where a player went, as a dotted line that ends at them. */
export function PlayerPathLayer({ path, dimension, layer }: PlayerPathLayerProps) {
    return (
        <RLayerVector zIndex={MAP_LAYER_Z.markers} {...KEEPS_MOVING}>
            {path.map((stretch, index) => {
                const { points } = stretch;
                if (stretch.dimension !== dimension || points.length < 2) return null;
                const isLatest = index === path.length - 1;
                return (
                    <React.Fragment key={`${points[0]}:${index}`}>
                        {(!isLatest || points.length > 2) && <Stretch points={isLatest ? points.slice(0, -1) : points} />}
                        {isLatest && <LastStep from={points[points.length - 2]} to={points[points.length - 1]} layer={layer} />}
                    </React.Fragment>
                );
            })}
        </RLayerVector>
    );
}
