import {
    ArrowsOutCardinalIcon,
    CloudSunIcon,
    HandIcon,
    PlusIcon,
    PolygonIcon,
    TrashIcon,
} from "@phosphor-icons/react";

import { SHOWS_PREVIEW } from "@/components/features/map/config/preview-places.ts";
import { useBaseMap } from "@/components/features/map/core/base-map-context.ts";
import { useEditor, type EditorMode } from "@/components/features/map/editor/editor-context.ts";
import { EDITOR_THINGS, thingOf } from "@/components/features/map/editor/editor-things.tsx";
import { ChoiceButton } from "@/components/features/map/editor/editor-parts.tsx";
import { SkyPanel } from "@/components/features/map/editor/sky-panel.tsx";
import { MoveTool } from "@/components/features/map/editor/tools/move-tool.tsx";
import { REGION_LAYER, RegionDrawTool, RegionTool } from "@/components/features/map/editor/tools/region-tools.tsx";

const REGION = "region";

const ONLY_OVERWORLD = "Regions are only in the Overworld.";
const REGIONS_WAIT = SHOWS_PREVIEW ? undefined : "The API has no regions yet";

function MoveHint() {
    return "Drag a place to move it, or click it to edit it.";
}

function AddHint() {
    const { adding } = useEditor();
    const { seenLayerId } = useBaseMap();
    if (adding !== REGION) return "Click the block where it goes.";
    return seenLayerId === REGION_LAYER ? "Click each corner. Finish on the first one." : ONLY_OVERWORLD;
}

function AddChoices() {
    const { adding, setAdding } = useEditor();
    const { showLayer, seenLayerId } = useBaseMap();
    return (
        <div role="group" aria-label="What to add" className="flex gap-1">
            {EDITOR_THINGS.map(({ id, label, icon }) => (
                <ChoiceButton key={id} icon={icon} label={label} pressed={adding === id} onClick={() => setAdding(id)} />
            ))}
            <ChoiceButton
                icon={PolygonIcon}
                label="Region"
                comingSoon={REGIONS_WAIT}
                pressed={adding === REGION}
                onClick={() => {
                    setAdding(REGION);
                    if (seenLayerId !== REGION_LAYER) showLayer(REGION_LAYER);
                }}
            />
        </div>
    );
}

function AddTools() {
    const { adding } = useEditor();
    return adding === REGION ? <RegionDrawTool /> : null;
}

function RegionHint() {
    const { seenLayerId } = useBaseMap();
    return seenLayerId === REGION_LAYER ? "Click a region to edit it." : ONLY_OVERWORLD;
}

/** How close to the outline a click still belongs to it, in px. */
export const NEAR_OUTLINE = 12;

/** Every mode, in the order of their buttons. */
export const EDITOR_MODES: EditorMode[] = [
    { id: "pan", label: "Pan", icon: HandIcon },
    {
        id: "move",
        label: "Move",
        icon: ArrowsOutCardinalIcon,
        ungrouped: true,
        onClick: ({ markerId }, { openDialog }) => {
            const clicked = thingOf(markerId);
            if (clicked) openDialog({ type: "edit", ...clicked });
        },
        cursor: (markerId) => (thingOf(markerId) ? "grab" : undefined),
        Hint: MoveHint,
        Tools: MoveTool,
    },
    {
        id: "add",
        label: "Add",
        icon: PlusIcon,
        onClick: ({ at: [x, z] }, { adding, openDialog, spotAt }) => {
            const thing = EDITOR_THINGS.find(({ id }) => id === adding);
            if (thing) openDialog({ type: "new", thing, spot: spotAt(Math.floor(x), Math.floor(z)) });
        },
        cursor: () => "crosshair",
        showsEveryRegion: ({ adding }) => adding === REGION,
        hasPanel: ({ dialog }) => dialog?.type === "region",
        Hint: AddHint,
        Choices: AddChoices,
        Tools: AddTools,
    },
    {
        id: "regions",
        label: "Regions",
        icon: PolygonIcon,
        comingSoon: REGIONS_WAIT,
        onClick: (click, { clickRegion }) => clickRegion(click),
        showsEveryRegion: () => true,
        cursor: (_, { regionTool }) => (regionTool === "erase" ? "pointer" : regionTool === "hole" || regionTool === "part" ? "crosshair" : "default"),
        hasPanel: ({ regionId }) => regionId !== null,
        Hint: RegionHint,
        Tools: RegionTool,
    },
    { id: "sky", label: "Sky", icon: CloudSunIcon, testsSky: true, hasPanel: () => true, Tools: SkyPanel },
    { id: "remove", label: "Remove", icon: TrashIcon, comingSoon: "The API can't delete places yet" },
];
