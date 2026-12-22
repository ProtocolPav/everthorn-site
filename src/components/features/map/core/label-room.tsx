import React from "react";
import { useOL } from "rlayers";
import type Point from "ol/geom/Point";
import type VectorSource from "ol/source/Vector";

import {
    INTERACTIVE_LAYER_PROPS,
    resolveMarkerId,
    useMapInteraction,
} from "@/components/features/map/core/map-interaction-context.tsx";
import { measureName, type RegionNames } from "@/components/features/map/lib/region-names.ts";
import type { RegionShape } from "@/components/features/map/lib/regions.ts";
import { labelsUnder, labelsWithRoom, roomAt, stackPermanent, type Box } from "@/components/features/map/lib/label-room.ts";

const UPDATE_EVERY_MS = 120;
/** Half the size of a cluster's block, and the core of a pin's icon (it stands on its point). */
const CLUSTER_HALF = 16;
const ICON = { left: -4, right: 14, top: -22, bottom: 0 };

interface LabelRoomProps {
    /** The regions whose names are on the map, if any. */
    regions: RegionShape[] | null;
    regionNames: RegionNames;
}

/**
 * Decides which marker names show: those with room, minus any under the name being pointed at.
 * Runs while the map moves, so it writes straight to the labels instead of re-rendering React:
 * `data-room` remembers which names fit, `data-shown` is what's drawn. They differ while pointing
 * at a marker, so the names it covered come back afterwards. Permanent names that would cover each
 * other are stacked. Names of places make room for the names of regions.
 */
function LabelRoom({ regions, regionNames }: LabelRoomProps) {
    const { map } = useOL();
    const { hoveredId } = useMapInteraction();
    const updateRef = React.useRef<() => void>(undefined);
    const regionsRef = React.useRef(regions);
    regionsRef.current = regions;

    React.useEffect(() => {
        let timer: ReturnType<typeof setTimeout> | undefined;

        function iconBoxes(origin: DOMRect): (Box & { id: string })[] {
            return map
                .getAllLayers()
                .filter((layer) => Object.keys(INTERACTIVE_LAYER_PROPS).every((key) => layer.get(key)))
                .flatMap((layer) => (layer.getSource() as VectorSource | null)?.getFeatures() ?? [])
                .flatMap((feature) => {
                    const geometry = feature.getGeometry();
                    if (geometry?.getType() !== "Point") return [];
                    const pixel = map.getPixelFromCoordinate((geometry as Point).getCoordinates());
                    if (!pixel) return [];
                    const x = origin.left + pixel[0];
                    const y = origin.top + pixel[1];
                    const id = resolveMarkerId(feature);
                    const size = id
                        ? ICON
                        : { left: -CLUSTER_HALF, right: CLUSTER_HALF, top: -CLUSTER_HALF, bottom: CLUSTER_HALF };
                    return [{ id: id ?? "", left: x + size.left, right: x + size.right, top: y + size.top, bottom: y + size.bottom }];
                });
        }

        function regionNameBoxes(origin: DOMRect): (Box & { id: string })[] {
            const resolution = map.getView().getResolution() ?? 1;
            return (regionsRef.current ?? []).flatMap((shape) => {
                const { region, name } = shape;
                if (regionNames.crowded.has(region.id)) return [];
                const layout = measureName(region.name, name.width, 1 / resolution, regionNames.gathered.has(region.id));
                const pixel = layout && map.getPixelFromCoordinate([name.x, name.z]);
                if (!pixel) return [];
                const [x, y] = [origin.left + pixel[0], origin.top + pixel[1]];
                const half = layout.size / 2 + 2;
                return [{ id: "", left: x - layout.width / 2 - 2, right: x + layout.width / 2 + 2, top: y - half, bottom: y + half }];
            });
        }

        function update() {
            clearTimeout(timer);
            timer = undefined;
            const viewport = map.getViewport();
            if (!viewport) return;
            const origin = viewport.getBoundingClientRect();
            const elements = [...viewport.querySelectorAll<HTMLElement>("[data-label-id]")];
            // Measure everything first, then write, so the browser lays out only once
            const resting = elements.map((element) => {
                // The parent stays put when a name is moved into a stack
                const { left, top, right, bottom } = element.parentElement!.getBoundingClientRect();
                return {
                    id: element.dataset.labelId!,
                    priority: Number(element.dataset.labelPriority),
                    shown: element.dataset.room === "true",
                    permanent: element.dataset.permanent === "true",
                    left,
                    top,
                    right,
                    bottom,
                };
            });
            const labels = stackPermanent(resting);
            const fitting = labelsWithRoom(
                labels,
                [...iconBoxes(origin), ...regionNameBoxes(origin)],
                roomAt(map.getView().getZoom() ?? 0),
            );
            const hovered = labels[elements.findIndex((element) => element.dataset.hovered === "true")];
            const covered = hovered ? labelsUnder(hovered, labels) : new Set<string>();

            for (const [i, element] of elements.entries()) {
                const id = element.dataset.labelId!;
                element.style.translate = `${labels[i].left - resting[i].left}px ${labels[i].top - resting[i].top}px`;
                element.dataset.room = String(fitting.has(id));
                element.dataset.shown = String(fitting.has(id) && !covered.has(id));
                // A permanent name can still be under the hovered one, so draw that on top
                const container = element.closest<HTMLElement>(".ol-overlay-container");
                if (container) container.style.zIndex = id === hovered?.id ? "1" : "";
            }
        }
        updateRef.current = update;

        const schedule = () => {
            timer ??= setTimeout(update, UPDATE_EVERY_MS);
        };
        schedule();
        map.on("postrender", schedule);
        return () => {
            map.un("postrender", schedule);
            clearTimeout(timer);
        };
    }, [map, regionNames]);

    // Pointing at a marker doesn't redraw the map, so update right away
    React.useEffect(() => updateRef.current?.(), [hoveredId]);

    return null;
}

export { LabelRoom };
