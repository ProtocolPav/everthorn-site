import { MultiPoint, type MultiPolygon } from "ol/geom";
import { Circle, Fill, Stroke, Style, Text } from "ol/style";

import { NAME_FONT } from "@/components/features/map/lib/region-names.ts";

const dot = (radius: number, color: string) =>
    new Circle({ radius, fill: new Fill({ color }), stroke: new Stroke({ color: "rgba(0, 0, 0, 0.8)", width: 2 }) });

/** The regions that aren't being edited, while they're hidden on the map. */
export const OUTLINE_STYLE = new Style({ stroke: new Stroke({ color: "rgba(255, 255, 255, 0.45)", width: 1, lineDash: [4, 4] }) });

const LINE = [
    new Style({ stroke: new Stroke({ color: "rgba(0, 0, 0, 0.6)", width: 5 }) }),
    new Style({ stroke: new Stroke({ color: "white", width: 2 }), fill: new Fill({ color: "rgba(255, 255, 255, 0.08)" }) }),
];

/** The outline being edited, with a dot on every corner. */
export const EDITED_STYLE = [
    ...LINE,
    new Style({
        image: dot(5, "white"),
        geometry: (feature) => new MultiPoint((feature.getGeometry() as MultiPolygon).getCoordinates().flat(2)),
    }),
];

/** The spot on the outline that can be grabbed. */
export const GRAB_STYLE = new Style({ image: dot(7, "#fbbf24") });

/** While drawing: the outline so far, and the next corner under the mouse. */
export const DRAWING_STYLE = [...LINE, new Style({ image: dot(5, "#fbbf24") })];

/** A region's name, to drag. */
export function nameHandleStyle(name: string) {
    return new Style({
        text: new Text({
            text: name,
            font: `20px ${NAME_FONT}`,
            fill: new Fill({ color: "white" }),
            backgroundFill: new Fill({ color: "rgba(0, 0, 0, 0.6)" }),
            backgroundStroke: new Stroke({ color: "white", width: 2 }),
            padding: [6, 10, 6, 10],
        }),
    });
}

/** For a spot that only has a button on it. */
export const NOTHING = new Style({});
