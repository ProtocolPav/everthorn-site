import React from "react";
import { RLayerTile, useOL } from "rlayers";

import { letLayerFall } from "@/components/features/map/core/layer-fall.ts";
import { land, pickLayer, startFalling, type StackedLayer } from "@/components/features/map/lib/layer-stack.ts";
import { minecraftViewProjection, tileGrid } from "@/components/features/map/lib/projections.ts";
import { tileUrlTemplate } from "@/components/features/map/lib/tiles.ts";

interface TilesProps {
    layer: string;
    /** Falls into place on top of the layers below it. */
    falls: boolean;
    onPrepare: () => void;
    onStart: () => void;
    onLanded: () => void;
}

function Tiles({ layer, falls, onPrepare, onStart, onLanded }: TilesProps) {
    const { map } = useOL();
    const ref = React.useRef<RLayerTile>(null);
    const events = React.useRef({ onPrepare, onStart, onLanded });
    React.useLayoutEffect(() => {
        events.current = { onPrepare, onStart, onLanded };
    });

    // Before the layer is drawn for the first time
    React.useLayoutEffect(() => {
        if (!falls || !ref.current) return;
        return letLayerFall(map, ref.current.ol, {
            onPrepare: () => events.current.onPrepare(),
            onStart: () => events.current.onStart(),
            onLanded: () => events.current.onLanded(),
        });
    }, [map, falls]);

    return (
        <RLayerTile
            ref={ref}
            url={tileUrlTemplate(layer)}
            tileGrid={tileGrid}
            projection={minecraftViewProjection}
            // Crisp block pixels when upscaling past the native tile zoom
            noIterpolation={true}
        />
    );
}

interface WorldTileLayerProps {
    layer: string;
    /** A newly picked layer is about to appear: time to put its pins in place. */
    onPrepare?: (layer: string) => void;
    /** Its first pieces are growing: time to show the pins. */
    onAppear?: () => void;
}

/** The map itself. A newly picked layer falls into place on top of the old one, which stays until then. */
function WorldTileLayer({ layer, onPrepare, onAppear }: WorldTileLayerProps) {
    const [stack, setStack] = React.useState<StackedLayer[]>([{ key: 0, layer, falling: true }]);
    const picked = pickLayer(stack, layer);
    if (picked !== stack) setStack(picked);

    return picked.map((entry, index) => (
        <Tiles
            key={entry.key}
            layer={entry.layer}
            falls={index > 0}
            onPrepare={() => {
                setStack((current) => startFalling(current, entry.key));
                onPrepare?.(entry.layer);
            }}
            onStart={() => onAppear?.()}
            onLanded={() => setStack((current) => land(current, entry.key))}
        />
    ));
}

export { WorldTileLayer };
