import React from "react";
import type { Icon } from "@phosphor-icons/react";

import type { PinOut, ProjectOut } from "@/api/nexuscore/model";
import type { MapClick } from "@/components/features/map/core/base-map-context.ts";
import type { MapEdits } from "@/components/features/map/hooks/use-map-edits.ts";
import type { HistoryState } from "@/components/features/map/lib/edit-history.ts";
import type { Region } from "@/components/features/map/types";

/** A block in a dimension, for something new. */
export interface EditorSpot {
    coordinates: [number, number, number];
    dimension: string;
}

/**
 * Something with a place on the map that the editor can add, move and change. List it in `editor-things.tsx` and
 * every mode can use it. Its markers have the id `<id>:<number>`.
 */
export interface EditorThing {
    id: string;
    label: string;
    icon: Icon;
    /** Puts it on another block, after it was dragged there. */
    move: (edits: MapEdits, id: number, to: { x: number; z: number }, data: EditorData) => void;
    EditDialog: React.ComponentType<{ id: number; onClose: () => void }>;
    NewDialog: React.ComponentType<{ spot: EditorSpot; onClose: () => void }>;
}

/** What the things need to know about the map. */
export interface EditorData {
    pins: PinOut[];
    projects: ProjectOut[];
}

/** What the mouse does on the map. List it in `editor-modes.tsx` and it gets a button. */
export interface EditorMode {
    id: string;
    label: string;
    icon: Icon;
    /** Why it can't be used yet. */
    comingSoon?: string;
    /** Shows every pin on its own. */
    ungrouped?: boolean;
    /** Whether the regions inside others show from afar too. */
    showsEveryRegion?: (editor: Editor) => boolean;
    /** Shows the live sky, to try it out. */
    testsSky?: boolean;
    /** Handles clicks. Without it they open cards, like on the public map. */
    onClick?: (click: MapClick, editor: Editor) => void;
    cursor?: (markerId: string | null, editor: Editor) => string | undefined;
    /** Hides the hint and choices, for when a panel of its own takes over. */
    hasPanel?: (editor: Editor) => boolean;
    /** One line that says what to do. */
    Hint?: React.ComponentType;
    /** Its own buttons, next to the hint. */
    Choices?: React.ComponentType;
    /** Drawn on the map while it's on. */
    Tools?: React.ComponentType;
}

/** A section of the region panel. Each has one tool or more. */
export type RegionSection = "shape" | "colour" | "style" | "border" | "fill" | "name" | "pins";
/** What the mouse does to the region being edited, which also says what section is open. With most of them it only picks another one. */
export type RegionTool = "corners" | "hole" | "part" | "erase" | Exclude<RegionSection, "shape"> | "none";

export type EditorDialog =
    | { type: "edit"; thing: EditorThing; id: number }
    | { type: "new"; thing: EditorThing; spot: EditorSpot }
    | { type: "region"; region: Region };

export interface Editor extends HistoryState {
    mode: EditorMode;
    setMode: (id: string) => void;
    /** The id of the thing that Add puts down, or `region`. */
    adding: string;
    setAdding: (id: string) => void;
    dialog: EditorDialog | null;
    openDialog: (dialog: EditorDialog | null) => void;
    /** The region being edited. */
    regionId: string | null;
    selectRegion: (id: string | null, tool?: RegionTool) => void;
    regionTool: RegionTool;
    setRegionTool: (tool: RegionTool) => void;
    /** A block on the layer that's shown, at a usual height. */
    spotAt: (x: number, z: number) => EditorSpot;
    /** Picks the region that was clicked, or erases a piece of the one being edited. */
    clickRegion: (click: MapClick) => void;
    edits: MapEdits;
    takeBack: () => void;
    doAgain: () => void;
}

const EditorContext = React.createContext<Editor | null>(null);

export const EditorProvider = EditorContext.Provider;

export function useEditor(): Editor {
    const context = React.useContext(EditorContext);
    if (!context) throw new Error("useEditor must be used inside <MapEditor>");
    return context;
}
