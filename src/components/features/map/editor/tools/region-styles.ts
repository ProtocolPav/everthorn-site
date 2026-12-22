import { MultiPoint, type Polygon } from "ol/geom";
import { Circle, Fill, Stroke, Style } from "ol/style";

const dot = (radius: number, color: string) =>
    new Circle({ radius, fill: new Fill({ color }), stroke: new Stroke({ color: "rgba(0, 0, 0, 0.8)", width: 2 }) });

/** The real outline of the regions that aren't being edited. Their drawn border wanders around it. */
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
        geometry: (feature) => new MultiPoint((feature.getGeometry() as Polygon).getCoordinates()[0]),
    }),
];

/** The spot on the outline that can be grabbed. */
export const GRAB_STYLE = new Style({ image: dot(7, "#fbbf24") });

/** While drawing: the outline so far, and the next corner under the mouse. */
export const DRAWING_STYLE = [...LINE, new Style({ image: dot(5, "#fbbf24") })];
