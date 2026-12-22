import React from "react";
import { Polygon } from "ol/geom";

import { BaseMap } from "@/components/features/map/base-map.tsx";
import { DEFAULT_LAYERS } from "@/components/features/map/config/map-defaults.ts";
import { useBaseMap, type MapExtension } from "@/components/features/map/core/base-map-context.ts";
import { EditorProvider, useEditor, type Editor, type EditorDialog } from "@/components/features/map/editor/editor-context.ts";
import { EditorDock, HistoryPanel } from "@/components/features/map/editor/editor-panels.tsx";
import { EDITOR_MODES, NEAR_OUTLINE } from "@/components/features/map/editor/editor-modes.tsx";
import { EDITOR_THINGS } from "@/components/features/map/editor/editor-things.tsx";
import { RegionDialog } from "@/components/features/map/editor/region-dialog.tsx";
import { useMapEdits } from "@/components/features/map/hooks/use-map-edits.ts";
import { useMapRegions } from "@/components/features/map/hooks/use-map-regions.ts";
import { pickRegion, ringOf } from "@/components/features/map/lib/region-shape.ts";
import { layerDimension } from "@/lib/dimensions.ts";

/** Undo and redo with the keyboard, and Esc to go back to looking around. */
function useShortcuts({ dialog, mode, regionId, setMode, selectRegion, takeBack, doAgain }: Editor) {
    const latest = React.useRef<(event: KeyboardEvent) => void>(() => {});
    latest.current = (event) => {
        const target = event.target as HTMLElement | null;
        // Text fields have their own undo
        if (event.defaultPrevented || dialog || target?.closest("input, textarea, [contenteditable=true], [role=dialog]")) return;
        if (event.key === "Escape") {
            if (regionId) selectRegion(null);
            else if (mode.id !== "pan") setMode("pan");
            return;
        }
        if (!event.metaKey && !event.ctrlKey) return;
        const key = event.key.toLowerCase();
        if (key === "z" && !event.shiftKey) takeBack();
        else if (key === "y" || key === "z") doAgain();
        else return;
        event.preventDefault();
    };
    React.useEffect(() => {
        const handleKey = (event: KeyboardEvent) => latest.current(event);
        window.addEventListener("keydown", handleKey);
        return () => window.removeEventListener("keydown", handleKey);
    }, []);
}

function EditorDialogs() {
    const { dialog, openDialog } = useEditor();
    const close = () => openDialog(null);
    if (!dialog) return null;
    if (dialog.type === "region") return <RegionDialog region={dialog.region} isNew={dialog.isNew} onClose={close} />;
    const { EditDialog, NewDialog } = dialog.thing;
    return dialog.type === "edit" ? <EditDialog id={dialog.id} onClose={close} /> : <NewDialog spot={dialog.spot} onClose={close} />;
}

/** The mode's tools and the dialogs, inside the map. */
function EditorTools({ layerRef }: { layerRef: React.RefObject<string> }) {
    const { mode } = useEditor();
    const { layer } = useBaseMap();
    React.useEffect(() => {
        layerRef.current = layer.id;
    }, [layerRef, layer.id]);
    return (
        <>
            {mode.Tools && <mode.Tools />}
            <EditorDialogs />
        </>
    );
}

/**
 * The public map with tools to change what's on it. To add more: a new kind of place goes in `editor-things.tsx`, a
 * new mode in `editor-modes.tsx`. For other maps, make another `MapExtension`.
 */
export function MapEditor() {
    const { edits, history, undo, redo, saving } = useMapEdits();
    const regions = useMapRegions();
    const [modeId, setModeId] = React.useState(EDITOR_MODES[0].id);
    const [adding, setAdding] = React.useState(EDITOR_THINGS[0].id);
    const [dialog, openDialog] = React.useState<EditorDialog | null>(null);
    const [regionId, selectRegion] = React.useState<string | null>(null);
    const layerRef = React.useRef(DEFAULT_LAYERS[0].id);
    const mode = EDITOR_MODES.find(({ id }) => id === modeId) ?? EDITOR_MODES[0];

    const editor: Editor = {
        mode,
        setMode: (id) => {
            setModeId(id);
            selectRegion(null);
        },
        adding,
        setAdding,
        dialog,
        openDialog,
        regionId,
        selectRegion,
        edits,
        undo,
        redo,
        saving,
        takeBack: () => void history.undo(),
        doAgain: () => void history.redo(),
        spotAt: (x, z) => ({
            // The map only knows a rough height for each layer
            coordinates: [x, DEFAULT_LAYERS.find(({ id }) => id === layerRef.current)?.height ?? 0, z],
            dimension: layerDimension(layerRef.current) ?? "minecraft:overworld",
        }),
        pickRegionAt: ({ at, resolution }) => {
            const edited = regions.find(({ id }) => id === regionId);
            if (edited) {
                // Corners are grabbed from just outside too
                const [x, z] = new Polygon([ringOf(edited.polygon)]).getClosestPoint(at);
                if (Math.hypot(x - at[0], z - at[1]) / resolution < NEAR_OUTLINE && !pickRegion(at, [edited], null)) return;
            }
            selectRegion(pickRegion(at, regions, regionId)?.id ?? null);
        },
    };
    useShortcuts(editor);

    // The extension stays the same until the mode changes, and its clicks still use what's new
    const latest = React.useRef(editor);
    latest.current = editor;
    const extensions = React.useMemo<MapExtension[]>(
        () => [
            {
                id: "editor",
                dock: <EditorDock />,
                corner: <HistoryPanel />,
                children: <EditorTools layerRef={layerRef} />,
                ungrouped: mode.ungrouped,
                onClick: (click) => {
                    mode.onClick?.(click, latest.current);
                    return !!mode.onClick;
                },
                cursor: mode.cursor,
            },
        ],
        [mode],
    );

    return (
        <EditorProvider value={editor}>
            <BaseMap extensions={extensions} />
        </EditorProvider>
    );
}
