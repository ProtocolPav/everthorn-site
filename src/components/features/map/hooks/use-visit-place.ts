import { flushSync } from "react-dom";
import { easeOut, inAndOut } from "ol/easing";
import { useOL } from "rlayers";

import { freezeGround } from "@/components/features/map/core/frozen-ground.ts";
import { useMapInteraction } from "@/components/features/map/core/map-interaction-context.tsx";
import { SPOT, type Place } from "@/components/features/map/lib/map-search.ts";
import { MAP_ZOOM } from "@/components/features/map/lib/projections.ts";
import { SHORT_FLIGHT_MS, arrivalZoom, fittingZoom, flightZoom } from "@/components/features/map/lib/visit-camera.ts";

const LONG_FLIGHT_MS = 1300;
/** A pin arrives this far below the middle of the screen, in pixels, so its card fits above it. */
const ROOM_FOR_CARD = 90;

interface VisitOptions {
    layer: string;
    /** Whether pins of this kind are on the map, besides the one that's visited. */
    isShown: (kind: string) => boolean;
    places: Place[];
    /** Shows the place's layer and its kind of pin. */
    onReveal: (place: Place) => void;
}

/** Flies to a place and opens its card. For a player, the map then follows them. */
export function useVisitPlace({ layer, isShown, places, onReveal }: VisitOptions): (place: Place) => void {
    const { map } = useOL();
    const { select, request } = useMapInteraction();

    return (place) => {
        const view = map.getView();
        const [currentZoom, center] = [view.getZoom() ?? MAP_ZOOM.default, view.getCenter() ?? [0, 0]];
        const isPin = place.kind !== "players" && place.kind !== SPOT;
        // Quests are never in a group, so there's nothing to zoom in past
        const neighbours = isPin && place.kind !== "quests"
            ? places.filter((other) => other.id !== place.id && other.layer === place.layer && (other.kind === place.kind || isShown(other.kind)))
            : [];
        const screen = Math.min(...(map.getSize() ?? [1000, 1000]));
        const zoom = Math.min(arrivalZoom(place, neighbours, currentZoom), place.radius ? fittingZoom(place.radius, screen) : MAP_ZOOM.max);
        const target = [place.x, place.z - (isPin ? ROOM_FOR_CARD * view.getResolutionForZoom(zoom) : 0)];

        // Lets go of a followed player, who would hold on to the camera
        flushSync(() => select(null));
        view.cancelAnimations();

        if (place.layer !== layer) {
            // Flying there makes no sense: coordinates differ between layers. The new one flows in over the old
            freezeGround(map);
            flushSync(() => onReveal(place));
            view.setZoom(zoom);
            view.setCenter(target);
            map.renderSync();
            request(place.id);
            return;
        }

        onReveal(place);
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            view.setZoom(zoom);
            view.setCenter(target);
            request(place.id);
            return;
        }
        const distance = Math.hypot(target[0] - center[0], target[1] - center[1]);
        const top = flightZoom(distance, screen, currentZoom, zoom);
        const duration = top === null ? SHORT_FLIGHT_MS : LONG_FLIGHT_MS;
        view.animate({ center: target, duration, easing: top === null ? easeOut : inAndOut }, (arrived) => {
            // Someone took over the map on the way
            if (arrived) request(place.id);
        });
        if (top === null) view.animate({ zoom, duration, easing: easeOut });
        else view.animate({ zoom: top, duration: duration / 2, easing: easeOut }, { zoom, duration: duration / 2, easing: inAndOut });
    };
}
