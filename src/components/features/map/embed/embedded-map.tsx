import React from "react";
import { ArrowSquareOutIcon, MinusIcon, PencilSimpleIcon, PlusIcon } from "@phosphor-icons/react";
import { useOL } from "rlayers";

import { BaseMap, type MapStart } from "@/components/features/map/base-map.tsx";
import type { MapExtension } from "@/components/features/map/core/base-map-context.ts";
import { EditorButton, EditorPanel } from "@/components/features/map/editor/editor-parts.tsx";
import { MAP_ZOOM } from "@/components/features/map/lib/projections.ts";
import { cn } from "@/lib/utils.ts";

const ZOOM_MS = 250;

/** For an extension's `corner`. */
export function ZoomButtons() {
    const { map } = useOL();
    const zoomBy = (levels: number) => {
        const view = map.getView();
        const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        view.cancelAnimations();
        view.animate({ zoom: Math.round(view.getZoom() ?? MAP_ZOOM.default) + levels, duration: isCalm ? 0 : ZOOM_MS });
    };
    return (
        <EditorPanel className="flex-col">
            <EditorButton size="icon" aria-label="Zoom in" title="Zoom in" onClick={() => zoomBy(1)}>
                <PlusIcon weight="bold" />
            </EditorButton>
            <EditorButton size="icon" aria-label="Zoom out" title="Zoom out" onClick={() => zoomBy(-1)}>
                <MinusIcon weight="bold" />
            </EditorButton>
        </EditorPanel>
    );
}

/** To move it, in the Map Editor. For an extension's `corner`. */
export function EditOnMapButton({ href }: { href: string }) {
    return (
        <EditorPanel>
            <EditorButton asChild className="h-9 gap-1.5 px-3">
                <a href={href} target="_blank" rel="noreferrer">
                    <PencilSimpleIcon weight="bold" className="size-3.5" />
                    Edit on map
                </a>
            </EditorButton>
        </EditorPanel>
    );
}

/** To look around, on the full map. For an extension's `corner`. */
export function OpenMapButton({ href }: { href: string }) {
    return (
        <EditorPanel>
            <EditorButton asChild size="icon">
                <a href={href} target="_blank" rel="noreferrer" aria-label="Open on the map" title="Open on the map">
                    <ArrowSquareOutIcon weight="bold" />
                </a>
            </EditorButton>
        </EditorPanel>
    );
}

/** Lies over the map and under the buttons, so scrolling, dragging and clicking stay with the page. */
function Cover() {
    return <div data-slot="embedded-map-cover" className="absolute inset-0 z-5" />;
}

const PART_OF_A_PAGE: MapExtension = { id: "embedded", corner: <ZoomButtons />, children: <Cover /> };
const PICTURE_IN_A_PAGE: MapExtension = { id: "embedded", children: <Cover /> };

interface EmbeddedMapProps {
    /** Where it opens. Later changes don't move the map. */
    start: MapStart;
    /** What it shows besides the world. Keep the list the same while nothing changes. */
    extensions: MapExtension[];
    /** Only these kinds of pins, by id. */
    shows?: string[];
    /** Leaves out pending projects, for a map everyone can see. */
    hidesPending?: boolean;
    /** Can't be zoomed either. */
    still?: boolean;
    className?: string;
}

/**
 * The map as a picture in a page, as large as its container: it only zooms, with its buttons, and an extension
 * decides what's in the middle. It needs the browser, so load it with `lazy` inside `ClientOnly`.
 */
export function EmbeddedMap({ start, extensions, shows, hidesPending, still = false, className }: EmbeddedMapProps) {
    const all = React.useMemo(() => [...extensions, still ? PICTURE_IN_A_PAGE : PART_OF_A_PAGE], [extensions, still]);
    return (
        <div data-slot="embedded-map" className={cn("relative isolate size-full overflow-hidden rounded-xl [&_.ol-viewport]:isolate", className)}>
            <BaseMap start={start} controls={false} shows={shows} hidesPending={hidesPending} extensions={all} />
        </div>
    );
}
