import React from "react";
import { RFeature, RLayerVector, useOL } from "rlayers";
import Collection from "ol/Collection";
import Feature from "ol/Feature";
import { Polygon } from "ol/geom";
import DoubleClickZoom from "ol/interaction/DoubleClickZoom";
import Draw from "ol/interaction/Draw";
import Modify from "ol/interaction/Modify";
import Snap from "ol/interaction/Snap";

import { REGION_COLOURS } from "@/components/features/map/config/region-colours.ts";
import { useBaseMap } from "@/components/features/map/core/base-map-context.ts";
import { MAP_LAYER_Z } from "@/components/features/map/core/layer-order.ts";
import { useEditor } from "@/components/features/map/editor/editor-context.ts";
import { DRAWING_STYLE, EDITED_STYLE, GRAB_STYLE, OUTLINE_STYLE } from "@/components/features/map/editor/tools/region-styles.ts";
import { useMapRegions } from "@/components/features/map/hooks/use-map-regions.ts";
import { cornersOf, ringOf, sameCorners } from "@/components/features/map/lib/region-shape.ts";
import type { Region } from "@/components/features/map/types";

/** Regions are only on this layer. */
export const REGION_LAYER = "overworld";

/** New corners stick to the outlines of these regions. They're only drawn while the regions are hidden. */
function Outlines({ regions }: { regions: Region[] }) {
    const { map } = useOL();
    const { isDrawn } = useBaseMap();
    const outlines = React.useMemo(() => regions.map((region) => new Feature(new Polygon([ringOf(region.polygon)]))), [regions]);

    React.useEffect(() => {
        const snap = new Snap({ features: new Collection(outlines) });
        map.addInteraction(snap);
        // It has to be the last one, to move the pointer before the others see it
        const stayLast = () => {
            const interactions = map.getInteractions();
            if (interactions.item(interactions.getLength() - 1) === snap) return;
            interactions.un("add", stayLast);
            interactions.remove(snap);
            interactions.push(snap);
            interactions.on("add", stayLast);
        };
        map.getInteractions().on("add", stayLast);
        return () => {
            map.getInteractions().un("add", stayLast);
            map.removeInteraction(snap);
        };
    }, [map, outlines]);

    if (isDrawn("regions")) return null;
    return (
        <RLayerVector zIndex={MAP_LAYER_Z.outlines}>
            {outlines.map((outline, i) => (
                <RFeature key={regions[i].id} geometry={outline.getGeometry()} style={OUTLINE_STYLE} />
            ))}
        </RLayerVector>
    );
}

/** The corners of a region, to drag. */
function Corners({ region }: { region: Region }) {
    const { map } = useOL();
    const { edits } = useEditor();
    const latest = React.useRef({ region, edits });
    latest.current = { region, edits };
    const feature = React.useMemo(() => {
        const outline = new Feature(new Polygon([ringOf(region.polygon)]));
        outline.setStyle(EDITED_STYLE);
        return outline;
    }, [region]);

    React.useEffect(() => {
        const modify = new Modify({ features: new Collection([feature]), style: GRAB_STYLE });
        modify.on("modifyend", () => {
            const { region, edits } = latest.current;
            const polygon = cornersOf((feature.getGeometry() as Polygon).getCoordinates()[0]);
            if (polygon.length < 3 || sameCorners(polygon, region.polygon)) {
                feature.setGeometry(new Polygon([ringOf(region.polygon)]));
                return;
            }
            void edits.saveRegion({ ...region, polygon }, `Reshape ${region.name}`);
        });
        map.addInteraction(modify);
        return () => {
            map.removeInteraction(modify);
        };
    }, [map, feature]);

    return (
        <RLayerVector zIndex={MAP_LAYER_Z.players}>
            <RFeature key={region.id} feature={feature} />
        </RLayerVector>
    );
}

/** The corners of the region being edited. */
export function RegionTool() {
    const { seenLayerId } = useBaseMap();
    const { regionId } = useEditor();
    const regions = useMapRegions();
    const others = React.useMemo(() => regions.filter(({ id }) => id !== regionId), [regions, regionId]);
    const edited = regions.find(({ id }) => id === regionId);

    if (seenLayerId !== REGION_LAYER) return null;
    return (
        <>
            {edited && <Corners region={edited} />}
            <Outlines regions={others} />
        </>
    );
}

/** Draws a new region corner by corner. */
export function RegionDrawTool() {
    const { map } = useOL();
    const { seenLayerId } = useBaseMap();
    const { dialog, openDialog } = useEditor();
    const regions = useMapRegions();
    const drawn = dialog?.type === "region" && dialog.isNew ? dialog.region : null;
    const isDrawing = seenLayerId === REGION_LAYER && !dialog;
    const latest = React.useRef({ openDialog, count: regions.length });
    latest.current = { openDialog, count: regions.length };

    React.useEffect(() => {
        if (!isDrawing) return;
        const draw = new Draw({ type: "Polygon", style: DRAWING_STYLE, stopClick: true });
        let hasCorners = false;
        draw.on("drawstart", () => {
            hasCorners = true;
        });
        draw.on("drawabort", () => {
            hasCorners = false;
        });
        draw.on("drawend", ({ feature }) => {
            hasCorners = false;
            const polygon = cornersOf((feature.getGeometry() as Polygon).getCoordinates()[0]);
            if (polygon.length < 3) return;
            const { openDialog, count } = latest.current;
            const region = { id: `region-${Date.now()}`, name: "", color: REGION_COLOURS[count % REGION_COLOURS.length], polygon };
            openDialog({ type: "region", isNew: true, region });
        });

        // Finishing with a double click shouldn't zoom in as well
        const zooms = map.getInteractions().getArray().filter((interaction) => interaction instanceof DoubleClickZoom);
        for (const zoom of zooms) zoom.setActive(false);

        // Before the editor's own shortcuts: here they take back the last corner, or the whole outline
        const handleKey = (event: KeyboardEvent) => {
            if (!hasCorners) return;
            const isUndo = (event.metaKey || event.ctrlKey) && !event.shiftKey && event.key.toLowerCase() === "z";
            if (event.key === "Escape") draw.abortDrawing();
            else if (event.key === "Backspace" || isUndo) draw.removeLastPoint();
            else return;
            event.preventDefault();
        };
        window.addEventListener("keydown", handleKey, true);
        map.addInteraction(draw);
        return () => {
            window.removeEventListener("keydown", handleKey, true);
            for (const zoom of zooms) zoom.setActive(true);
            map.removeInteraction(draw);
        };
    }, [map, isDrawing]);

    const outline = React.useMemo(() => drawn && new Polygon([ringOf(drawn.polygon)]), [drawn]);

    if (seenLayerId !== REGION_LAYER) return null;
    return (
        <>
            {outline && (
                <RLayerVector zIndex={MAP_LAYER_Z.players}>
                    <RFeature geometry={outline} style={EDITED_STYLE} />
                </RLayerVector>
            )}
            <Outlines regions={regions} />
        </>
    );
}
