import React from "react";

import type { PinOut, ProjectOut } from "@/api/nexuscore/model";
import type { MapSky } from "@/components/features/map/hooks/use-sky.ts";
import type { Place } from "@/components/features/map/lib/map-search.ts";
import type { RegionShape } from "@/components/features/map/lib/regions.ts";
import type { Toggle } from "@/components/features/map/types";

/** A click or tap on the map. */
export interface MapClick {
    /** The marker that was hit, e.g. `pin:12`. Not set for groups. */
    markerId: string | null;
    /** A group was hit, which opens when nothing else handles the click. */
    isGroup: boolean;
    /** Minecraft `[x, z]`, not rounded to a block. */
    at: [number, number];
    /** Blocks per pixel. */
    resolution: number;
}

/**
 * Something a map can do besides showing the world, like the visitor's quests or the editor. Every map lists the
 * ones it wants. Keep it the same object while nothing changes (`useMemo`), because pins redraw along with it.
 */
export interface MapExtension {
    id: string;
    /** Its own kinds of pins. They come and go like the map's. */
    kinds?: Toggle[];
    /** What the search finds besides projects and pins. */
    places?: Place[];
    /** A place was found with the search, or has to be shown for another reason. */
    onReveal?: (place: Place) => void;
    /** Panels at the top middle of the map, in a column. For its main tools. As high as the control bar with `h-9` buttons. */
    dock?: React.ReactNode;
    /** A panel in the top right corner. Where the map is narrow there's room for one column of buttons next to the control bar. */
    corner?: React.ReactNode;
    /** Layers, tools and dialogs. They're inside the map, so they can use `useOL` and `useBaseMap`. */
    children?: React.ReactNode;
    /** Markers the map leaves out, because the extension draws them itself, e.g. `project:12`. */
    hides?: string[];
    /** Shows every pin on its own, so each can be grabbed. */
    ungrouped?: boolean;
    /** Also shows the regions inside others that are too small to see from here, to work on them. */
    showsEveryRegion?: boolean;
    /** Shows the live sky, and lets the extension change it (`useBaseMap().sky`). */
    testsSky?: boolean;
    /** Return `true` to handle a click instead of the map. */
    onClick?: (click: MapClick) => boolean;
    /** The mouse cursor over a marker, or over the map (`null`). */
    cursor?: (markerId: string | null) => string | undefined;
}

interface BaseMapValue {
    /** The layer that was picked. */
    layer: Toggle;
    /** The layer that can be seen. It follows once the picked one has loaded. */
    seenLayerId: string;
    projects: ProjectOut[];
    pins: PinOut[];
    /** Whether pins of this kind are drawn. Kinds that are on their way out still are. */
    isDrawn: (kind: string) => boolean;
    /** Every region as it's drawn, largest first. */
    regions: RegionShape[];
    /** The time of day, weather and effects. */
    sky: MapSky;
    /** Shows another layer. */
    showLayer: (id: string) => void;
    /** Shows a place's layer and its kind of pin. */
    reveal: (place: Place) => void;
}

const BaseMapContext = React.createContext<BaseMapValue | null>(null);

export const BaseMapProvider = BaseMapContext.Provider;

export function useBaseMap(): BaseMapValue {
    const context = React.useContext(BaseMapContext);
    if (!context) throw new Error("useBaseMap must be used inside <BaseMap>");
    return context;
}
