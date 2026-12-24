import React from "react";
import { useOL } from "rlayers";
import type { MapBrowserEvent } from "ol";
import type { FeatureLike } from "ol/Feature";
import type Layer from "ol/layer/Layer";

import type { MapClick } from "@/components/features/map/core/base-map-context.ts";

/**
 * Map-wide marker interaction.
 *
 * Markers are canvas features, so instead of per-marker DOM listeners (Leaflet) there is one hit
 * test per click/hover for the whole map:
 *  - A feature with a `markerId` property is a marker: clicking toggles its popup (only one popup is
 *    open at a time, like Leaflet), hovering shows its label.
 *  - A cluster feature (from `ol/source/Cluster`) with a single member counts as that member.
 *  - Anything else is passed to the handlers its layer registered (e.g. cluster click/hover).
 *  - Clicking empty map closes the popup (Leaflet `closePopupOnClick`).
 */

const MARKER_ID = "markerId";
const INTERACTIVE = "interactive";
const HIT_TOLERANCE = 3;

/** Layer properties that make a vector layer's features hit-testable. */
const INTERACTIVE_LAYER_PROPS = { [INTERACTIVE]: true } as const;

interface LayerHandlers {
    /** Return `true` if the click was handled. */
    click?: (feature: FeatureLike, event: MapBrowserEvent) => boolean;
    /** Called with the hovered feature, or `null` when the pointer leaves it. */
    hover?: (feature: FeatureLike | null) => void;
}

interface MapInteractionContextValue {
    selectedId: string | null;
    hoveredId: string | null;
    select: (id: string | null) => void;
    /** Closes the popup only if `id` is the one open. */
    deselect: (id: string) => void;
    /** The marker to select as soon as it's on the map, on its own. */
    requestedId: string | null;
    /** Selects a marker once it can be seen, like after flying there or changing the layer. */
    request: (id: string | null) => void;
    registerLayer: (layer: Layer, handlers: LayerHandlers) => () => void;
}

const MapInteractionContext = React.createContext<MapInteractionContextValue | null>(null);

interface Hit {
    feature: FeatureLike;
    layer: Layer;
    markerId: string | null;
}

function resolveMarkerId(feature: FeatureLike): string | null {
    const members = feature.get("features") as FeatureLike[] | undefined;
    if (members) {
        return members.length === 1 ? (members[0].get(MARKER_ID) ?? null) : null;
    }
    return feature.get(MARKER_ID) ?? null;
}

interface MapInteractionProviderProps {
    /** Return `true` to handle a click instead of opening or closing a popup. */
    onClick?: (click: MapClick) => boolean;
    /** The cursor over a marker or the map (`null`), or `undefined` for the usual one. */
    cursor?: (markerId: string | null) => string | undefined;
    children: React.ReactNode;
}

function MapInteractionProvider({ onClick, cursor, children }: MapInteractionProviderProps) {
    const { map } = useOL();
    // The listeners read the latest ones without subscribing again
    const latest = React.useRef({ onClick, cursor });
    latest.current = { onClick, cursor };
    const [selectedId, setSelectedId] = React.useState<string | null>(null);
    const [hoveredId, setHoveredId] = React.useState<string | null>(null);
    const [requestedId, request] = React.useState<string | null>(null);
    const handlersRef = React.useRef(new Map<Layer, LayerHandlers>());

    const select = React.useCallback((id: string | null) => {
        setSelectedId(id);
        request(null);
    }, []);

    const deselect = React.useCallback((id: string) => {
        setSelectedId((prev) => (prev === id ? null : prev));
    }, []);

    const registerLayer = React.useCallback((layer: Layer, handlers: LayerHandlers) => {
        handlersRef.current.set(layer, handlers);
        return () => {
            handlersRef.current.delete(layer);
        };
    }, []);

    React.useEffect(() => {
        function hitTest(pixel: number[]): Hit | null {
            let hit: Hit | null = null;
            map.forEachFeatureAtPixel(
                pixel,
                (feature, layer) => {
                    if (!layer) return false;
                    hit = { feature, layer, markerId: resolveMarkerId(feature) };
                    return true;
                },
                {
                    hitTolerance: HIT_TOLERANCE,
                    layerFilter: (layer) => layer.get(INTERACTIVE) === true,
                },
            );
            return hit;
        }

        let hovered: Hit | null = null;

        function setHovered(next: Hit | null) {
            const target = map.getTargetElement();
            const usual = next ? "pointer" : "";
            if (target) target.style.cursor = latest.current.cursor?.(next?.markerId ?? null) ?? usual;
            if (hovered?.feature === next?.feature) return;
            if (hovered && !hovered.markerId) handlersRef.current.get(hovered.layer)?.hover?.(null);
            hovered = next;
            if (next && !next.markerId) handlersRef.current.get(next.layer)?.hover?.(next.feature);
            setHoveredId(next?.markerId ?? null);
        }

        function handlePointerMove(e: MapBrowserEvent) {
            // Touch "hover" would flash labels while panning
            if (e.dragging || (e.originalEvent as PointerEvent).pointerType !== "mouse") return;
            setHovered(hitTest(e.pixel));
        }

        function handleClick(e: MapBrowserEvent) {
            const hit = hitTest(e.pixel);
            request(null);

            const click: MapClick = {
                markerId: hit?.markerId ?? null,
                isGroup: !!hit && !hit.markerId,
                at: [e.coordinate[0], e.coordinate[1]],
                resolution: map.getView().getResolution() ?? 1,
            };
            if (latest.current.onClick?.(click)) {
                setSelectedId(null);
                return;
            }

            if (hit?.markerId) {
                const id = hit.markerId;
                setSelectedId((prev) => (prev === id ? null : id));
                return;
            }

            if (hit && handlersRef.current.get(hit.layer)?.click?.(hit.feature, e)) {
                setSelectedId(null);
                return;
            }

            setSelectedId(null);
        }

        // Someone looks elsewhere, so nothing should open any more
        function handleDrag() {
            request(null);
        }

        function handleLeave() {
            setHovered(null);
        }

        const viewport = map.getViewport();

        if (!viewport) return;
        map.on("pointermove", handlePointerMove);
        map.on("click", handleClick);
        map.on("pointerdrag", handleDrag);
        viewport.addEventListener("pointerleave", handleLeave);

        return () => {
            map.un("pointermove", handlePointerMove);
            map.un("click", handleClick);
            map.un("pointerdrag", handleDrag);
            viewport.removeEventListener("pointerleave", handleLeave);
        };
    }, [map]);

    const value = React.useMemo(
        () => ({ selectedId, hoveredId, requestedId, select, deselect, request, registerLayer }),
        [selectedId, hoveredId, requestedId, select, deselect, registerLayer],
    );

    return <MapInteractionContext.Provider value={value}>{children}</MapInteractionContext.Provider>;
}

function useMapInteraction(): MapInteractionContextValue {
    const context = React.useContext(MapInteractionContext);
    if (!context) throw new Error("useMapInteraction must be used inside <MapInteractionProvider>");
    return context;
}

/** Selects a marker that was asked for, once it's `ready`: in its place, and not in a group. */
function useRequestedMarker(id: string, ready: boolean) {
    const { requestedId, select } = useMapInteraction();
    const isWanted = requestedId === id && ready;
    React.useEffect(() => {
        if (isWanted) select(id);
    }, [isWanted, select, id]);
}

export { MapInteractionProvider, useMapInteraction, useRequestedMarker, resolveMarkerId, MARKER_ID, INTERACTIVE_LAYER_PROPS };
export type { LayerHandlers };
