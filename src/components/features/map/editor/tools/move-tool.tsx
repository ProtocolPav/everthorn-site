import React from "react";
import { useOL } from "rlayers";
import type { Coordinate } from "ol/coordinate";
import type { Point } from "ol/geom";
import Translate from "ol/interaction/Translate";

import { useBaseMap } from "@/components/features/map/core/base-map-context.ts";
import { INTERACTIVE_LAYER_PROPS, MARKER_ID } from "@/components/features/map/core/map-interaction-context.tsx";
import { useEditor } from "@/components/features/map/editor/editor-context.ts";
import { thingOf } from "@/components/features/map/editor/editor-things.tsx";

/** A shorter drag was meant as a click, and zoomed out it would move something by many blocks. In px. */
const SHORTEST_DRAG = 4;

/** Drags markers to another block. */
export function MoveTool() {
    const { map } = useOL();
    const { edits } = useEditor();
    const { pins, projects } = useBaseMap();
    // The listeners read the latest ones without subscribing again
    const latest = React.useRef({ edits, pins, projects });
    latest.current = { edits, pins, projects };

    React.useEffect(() => {
        const translate = new Translate({
            hitTolerance: 3,
            layers: (layer) => Object.keys(INTERACTIVE_LAYER_PROPS).every((key) => layer.get(key)),
            filter: (feature) => thingOf(feature.get(MARKER_ID)) !== null,
        });
        let from: Coordinate = [0, 0];
        const setCursor = (cursor: string) => {
            const target = map.getTargetElement();
            if (target) target.style.cursor = cursor;
        };

        translate.on("translatestart", ({ features }) => {
            from = (features.item(0).getGeometry() as Point).getCoordinates();
            setCursor("grabbing");
        });
        translate.on("translateend", ({ features }) => {
            setCursor("grab");
            const feature = features.item(0);
            const point = feature.getGeometry() as Point;
            const [x, z] = point.getCoordinates();
            const dragged = Math.hypot(x - from[0], z - from[1]) / (map.getView().getResolution() ?? 1);
            const to = { x: Math.round(x), z: Math.round(z) };
            const moved = thingOf(feature.get(MARKER_ID));
            if (!moved || dragged < SHORTEST_DRAG || (to.x === from[0] && to.z === from[1])) {
                point.setCoordinates(from);
                return;
            }
            point.setCoordinates([to.x, to.z]);
            const { edits, ...data } = latest.current;
            moved.thing.move(edits, moved.id, to, data);
        });

        map.addInteraction(translate);
        return () => {
            map.removeInteraction(translate);
        };
    }, [map]);

    return null;
}
