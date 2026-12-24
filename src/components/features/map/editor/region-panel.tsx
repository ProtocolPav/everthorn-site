import React from "react";
import { EraserIcon, ScissorsIcon, SelectionPlusIcon, XIcon, type Icon } from "@phosphor-icons/react";

import { useBaseMap } from "@/components/features/map/core/base-map-context.ts";
import { useEditor, type RegionSection, type RegionTool } from "@/components/features/map/editor/editor-context.ts";
import { EditorButton, EditorPanel } from "@/components/features/map/editor/editor-parts.tsx";
import { Amount, Choices, Hint, PanelSection } from "@/components/features/map/editor/region-fields.tsx";
import { BorderSection, ColourSection, describeLook, FillSection, StyleSection } from "@/components/features/map/editor/region-look.tsx";
import { REGION_LAYER } from "@/components/features/map/editor/tools/region-tools.tsx";
import { useMapRegions } from "@/components/features/map/hooks/use-map-regions.ts";
import { useRegionDraft, type RegionDraft } from "@/components/features/map/hooks/use-region-draft.ts";
import { canErase } from "@/components/features/map/lib/region-shape.ts";
import type { Region, RegionPins } from "@/components/features/map/types";

/** Without one of these, the corners can be dragged. */
const SHAPE_TOOLS: { id: RegionTool; label: string; icon: Icon; hint: string }[] = [
    { id: "hole", label: "Hole", icon: ScissorsIcon, hint: "Click around the land to leave out. Finish on the first corner." },
    { id: "part", label: "Part", icon: SelectionPlusIcon, hint: "Click around land that isn't connected. Finish on the first corner." },
    { id: "erase", label: "Erase", icon: EraserIcon, hint: "Click a hole to fill it, or a separate part to remove it." },
];

const PINS: { value: RegionPins; label: string; info: string }[] = [
    { value: "own", label: "Inside it", info: "Groups stay inside its border. From afar they gather in its name." },
    { value: "around", label: "With outside", info: "As if this region wasn't there. Good for a town in a kingdom." },
    { value: "loose", label: "Never", info: "Every pin shows on its own, also from afar." },
];

const NAMES = [
    { value: "shown", label: "Shown" },
    { value: "hidden", label: "Hidden" },
];

function ShapeSection({ region }: { region: Region }) {
    const { regionTool, setRegionTool } = useEditor();
    const hasPieces = canErase(region.parts);
    return (
        <>
            <div className="grid grid-cols-3 gap-1">
                {SHAPE_TOOLS.map(({ id, label, icon: ToolIcon }) => (
                    <EditorButton
                        key={id}
                        aria-pressed={regionTool === id}
                        disabled={id === "erase" && !hasPieces}
                        title={id === "erase" && !hasPieces ? "It has no holes or separate parts" : undefined}
                        onClick={() => setRegionTool(regionTool === id ? "corners" : id)}
                        className="h-7 min-w-0 gap-1.5 rounded-md px-0 has-[>svg]:px-0 pointer-coarse:h-9"
                    >
                        <ToolIcon weight="bold" className="size-3.5" />
                        {label}
                    </EditorButton>
                ))}
            </div>
            <Hint>{SHAPE_TOOLS.find(({ id }) => id === regionTool)?.hint ?? "Drag corners or edges. Alt-click a corner to remove it."}</Hint>
        </>
    );
}

function NameSection({ draft, preview, commit, change, isNew }: RegionDraft & { isNew: boolean }) {
    const isShown = draft.name_size > 0;
    return (
        <>
            <Choices
                label="Name on the map"
                value={isShown ? "shown" : "hidden"}
                options={NAMES}
                onChange={(next) => (next === "shown") !== isShown && change({ name_size: next === "shown" ? 1 : 0 })}
                className="grid-cols-2"
            />
            {isShown && (
                <Amount
                    label="Size"
                    shown={`${Math.round(draft.name_size * 100)}%`}
                    value={draft.name_size}
                    min={0.5}
                    max={2}
                    step={0.1}
                    onPreview={(size) => preview({ name_size: size })}
                    onCommit={commit}
                />
            )}
            {isShown && !isNew && (
                <>
                    <Hint>Drag the name on the map, or click a suggested spot.</Hint>
                    {draft.name_spot && (
                        <EditorButton onClick={() => change({ name_spot: null })} className="h-7 rounded-md pointer-coarse:h-9">
                            Place automatically
                        </EditorButton>
                    )}
                </>
            )}
        </>
    );
}

function PinsSection({ draft, change }: RegionDraft) {
    return (
        <>
            <Choices label="Group pins" value={draft.pins} options={PINS} onChange={(pins) => change({ pins })} className="grid-cols-3" />
            <Hint>{PINS.find(({ value }) => value === draft.pins)?.info}</Hint>
        </>
    );
}

/** Everything about one region. Changes save right away, and undo takes them back. A new region is added at the end. */
function RegionPanel({ region, isNew, onClose }: { region: Region; isNew: boolean; onClose: () => void }) {
    const { edits, setMode, selectRegion, regionTool, setRegionTool } = useEditor();
    const regionDraft = useRegionDraft(region, isNew, edits);
    const { draft, preview, commit } = regionDraft;
    // A new region has no corners to drag yet, so it starts with its style
    const isShaping = regionTool === "corners" || regionTool === "hole" || regionTool === "part" || regionTool === "erase";
    const openSection = !isShaping ? regionTool : isNew ? "style" : "shape";
    const look = describeLook(draft);
    const corners = region.parts.reduce((count, { outline, holes }) => count + [outline, ...holes].flat().length, 0);

    const sectionProps = (id: RegionSection) => ({
        isOpen: openSection === id,
        onToggle: () => setRegionTool(openSection === id ? "none" : id === "shape" ? "corners" : id),
    });
    const name = draft.name.trim();

    // A new region is on the map for as long as its panel is open, and stays once it's added
    const isAdded = React.useRef(false);
    React.useEffect(() => {
        if (!isNew) return;
        edits.previewRegion(region.id, region);
        return () => {
            if (!isAdded.current) edits.previewRegion(region.id, null);
        };
    }, [edits, isNew, region]);

    React.useEffect(() => {
        if (!isNew) return;
        const handleKey = (event: KeyboardEvent) => {
            if (event.key === "Escape" && !event.defaultPrevented) onClose();
        };
        window.addEventListener("keydown", handleKey);
        return () => window.removeEventListener("keydown", handleKey);
    }, [isNew, onClose]);

    async function add() {
        isAdded.current = true;
        // Off the map again, so that undo takes it away
        edits.previewRegion(region.id, null);
        setMode("regions");
        await edits.saveRegion({ ...draft, name }, `Add ${name}`);
        // Ready to adjust its corners
        selectRegion(region.id);
    }

    return (
        <div className="@container pointer-events-none absolute inset-0 z-10">
            <EditorPanel
                role={isNew ? "dialog" : "group"}
                aria-label={isNew ? "New region" : `Edit ${region.name}`}
                // Under the control bar and as wide as it. Where the dock is under there too, it goes below that
                className="pointer-events-auto absolute inset-x-2.5 bottom-2.5 max-h-[45%] flex-col bg-background/75 shadow-xl @xl:top-[118px] @xl:right-auto @xl:bottom-auto @xl:max-h-[calc(100%-128px)] @xl:w-[280px] @4xl:top-[64px] @4xl:max-h-[calc(100%-74px)]"
            >
                <form
                    className="flex gap-1"
                    onSubmit={(event) => {
                        event.preventDefault();
                        if (!isNew) commit();
                        else if (name) void add();
                    }}
                >
                    <input
                        type="text"
                        aria-label="Name"
                        placeholder="Name this region"
                        value={draft.name}
                        onChange={(event) => preview({ name: event.target.value })}
                        onBlur={commit}
                        autoFocus={isNew}
                        autoComplete="off"
                        spellCheck={false}
                        maxLength={60}
                        className="h-9 min-w-0 flex-1 rounded-lg bg-white/10 px-3 font-minecraft-seven text-sm text-white outline-none select-text transition-colors duration-150 placeholder:text-white/60 focus:bg-white/15 pointer-coarse:text-base"
                    />
                    <EditorButton size="icon" aria-label="Close" onClick={onClose}>
                        <XIcon weight="bold" />
                    </EditorButton>
                </form>
                <div className="flex min-h-0 flex-col gap-0.5 overflow-y-auto overscroll-contain">
                    {!isNew && (
                        <PanelSection label="Shape" value={`${corners} corners`} {...sectionProps("shape")}>
                            <ShapeSection region={region} />
                        </PanelSection>
                    )}
                    <PanelSection
                        label="Colour"
                        value={
                            <>
                                <span className="size-3 rounded-xs" style={{ backgroundColor: draft.color }} />
                                {look.colour}
                            </>
                        }
                        {...sectionProps("colour")}
                    >
                        <ColourSection {...regionDraft} />
                    </PanelSection>
                    <PanelSection label="Style" value={look.style} {...sectionProps("style")}>
                        <StyleSection {...regionDraft} />
                    </PanelSection>
                    <PanelSection label="Border" value={look.border} {...sectionProps("border")}>
                        <BorderSection {...regionDraft} />
                    </PanelSection>
                    <PanelSection label="Fill" value={look.fill} {...sectionProps("fill")}>
                        <FillSection {...regionDraft} />
                    </PanelSection>
                    <PanelSection label="Name" value={draft.name_size === 0 ? "Hidden" : draft.name_spot ? "Placed by hand" : "Automatic"} {...sectionProps("name")}>
                        <NameSection {...regionDraft} isNew={isNew} />
                    </PanelSection>
                    <PanelSection label="Group pins" value={PINS.find(({ value }) => value === draft.pins)?.label} {...sectionProps("pins")}>
                        <PinsSection {...regionDraft} />
                    </PanelSection>
                </div>
                {isNew && (
                    <div className="grid grid-cols-2 gap-1">
                        <EditorButton onClick={onClose} className="h-9">
                            Cancel
                        </EditorButton>
                        <EditorButton
                            disabled={!name}
                            onClick={() => void add()}
                            className="h-9 bg-white text-black hover:bg-white/85 hover:text-black dark:hover:bg-white/85"
                        >
                            Add region
                        </EditorButton>
                    </div>
                )}
                <p className="px-2.5 pt-0.5 pb-1 text-xs leading-4 text-white/60">Resets on reload until the API has regions.</p>
            </EditorPanel>
        </div>
    );
}

/** The panel of a region that was just drawn. */
export function NewRegionPanel({ region, onClose }: { region: Region; onClose: () => void }) {
    return <RegionPanel region={region} isNew onClose={onClose} />;
}

/** The panel of the region that's picked, if there is one. */
export function EditedRegionPanel() {
    const { regionId, selectRegion } = useEditor();
    const { seenLayerId } = useBaseMap();
    // It's gone when adding it was undone
    const region = useMapRegions().find(({ id }) => id === regionId);
    if (!region || seenLayerId !== REGION_LAYER) return null;
    return <RegionPanel key={region.id} region={region} isNew={false} onClose={() => selectRegion(null)} />;
}
