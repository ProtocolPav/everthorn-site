import React from "react";
import type RenderEvent from "ol/render/Event";
import { RLayerTile, useOL } from "rlayers";

import type { Daylight } from "@/components/features/map/core/daylight.ts";
import { keepDrawing } from "@/components/features/map/core/keep-drawing.ts";
import { letLayerFall } from "@/components/features/map/core/layer-fall.ts";
import { land, pickLayer, startFalling, type StackedLayer } from "@/components/features/map/lib/layer-stack.ts";
import { minecraftViewProjection, tileGrid } from "@/components/features/map/lib/projections.ts";
import { tileUrlTemplate } from "@/components/features/map/lib/tiles.ts";

interface TilesProps {
    layer: string;
    /** Falls into place on top of the layers below it. */
    falls: boolean;
    /** There is no other ground, so nothing else draws on its canvas. */
    isAlone: boolean;
    onPrepare: () => void;
    onStart: () => void;
    onLanded: () => void;
    daylight?: Daylight;
}

function Tiles({ layer, falls, isAlone, onPrepare, onStart, onLanded, daylight }: TilesProps) {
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
            onDrawn: daylight && ((event, pieces) => daylight.shade(event, pieces)),
        });
    }, [map, falls, daylight]);

    React.useLayoutEffect(() => {
        const layer = ref.current?.ol;
        if (falls || !daylight || !layer) return;
        const shade = (event: RenderEvent) => daylight.shade(event);
        layer.on("postrender", shade);
        layer.changed();
        return () => layer.un("postrender", shade);
    }, [falls, daylight]);

    React.useLayoutEffect(() => {
        const layer = ref.current?.ol;
        if (falls || !isAlone || !layer) return;
        return keepDrawing(layer, () => daylight?.version ?? 0);
    }, [falls, isAlone, daylight]);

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
    /** The time of day. Only the overworld has a sun. */
    daylight?: Daylight;
}

/** The map itself. A newly picked layer falls into place on top of the old one, which stays until then. */
function WorldTileLayer({ layer, onPrepare, onAppear, daylight }: WorldTileLayerProps) {
    const { map } = useOL();
    React.useEffect(() => {
        if (!daylight) return;
        daylight.redraw = () => map.render();
        map.render();
        return () => {
            daylight.redraw = undefined;
        };
    }, [map, daylight]);

    const [stack, setStack] = React.useState<StackedLayer[]>([{ key: 0, layer, falling: true }]);
    const picked = pickLayer(stack, layer);
    if (picked !== stack) setStack(picked);

    return picked.map((entry, index) => (
        <Tiles
            key={entry.key}
            layer={entry.layer}
            falls={index > 0}
            isAlone={picked.length === 1}
            daylight={entry.layer === "overworld" ? daylight : undefined}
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
