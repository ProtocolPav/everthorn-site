import React from "react";
import {
    ArrowLeftIcon,
    MapPinAreaIcon,
    CaretRightIcon,
    CrosshairIcon,
    PlusIcon,
    TrashIcon,
    type Icon,
} from "@phosphor-icons/react";

import { DialogDescription, DialogTitle } from "@/components/ui/dialog.tsx";
import { EditorButton, EditorPanel } from "@/components/features/map/editor/editor-parts.tsx";
import { SpotHint, SpotNumbers } from "@/components/features/map/picker/spot-map.tsx";
import { CUSTOMIZATIONS } from "@/components/features/quests/config/customization-options.ts";
import { OBJECTIVE_TYPES } from "@/components/features/quests/config/form-options.ts";
import { canRemoveSpot, kindsToAdd, type QuestDraft, type QuestSpot, type SpotKind } from "@/components/features/quests/editor/lib/quest-spots.ts";
import type { ObjectiveFormValues } from "@/components/features/quests/schemas/quest-form.tsx";
import { dimensionLabel } from "@/lib/dimensions.ts";
import { cn } from "@/lib/utils.ts";

const LOCATE = "Locate";

/** In the words of the form, so it's clear what is what. */
const KINDS: Record<SpotKind, { label: string; icon: Icon; info: string }> = {
    visit: { label: LOCATE, icon: MapPinAreaIcon, info: "A target. Players complete it by going there." },
    location: { label: CUSTOMIZATIONS.location.display, icon: CUSTOMIZATIONS.location.icon, info: "A requirement. The objective only counts around it." },
    waypoint: { label: CUSTOMIZATIONS.waypoint.display, icon: CUSTOMIZATIONS.waypoint.icon, info: "A marker in the game that shows the way." },
};

/** A spot that's being added. */
export interface NewSpot {
    /** `null` for a new objective. */
    objective: number | null;
    /** `null` until it's chosen. After that, the next click on the map puts it down. */
    kind: SpotKind | null;
}

interface SpotPanelProps {
    draft: QuestDraft;
    spots: QuestSpot[];
    active: QuestSpot | null;
    /** Just added, so its name is still missing. */
    addedId: string | null;
    adding: NewSpot | null;
    /** The next click on the map moves the active spot there. */
    isMoving: boolean;
    onPick: (id: string | null) => void;
    onAdd: (spot: NewSpot | null) => void;
    onMove: (isMoving: boolean) => void;
    onDescribe: (spot: QuestSpot, text: string) => void;
    onRemove: (spot: QuestSpot) => void;
}

const ROW =
    "flex w-full min-w-0 cursor-pointer touch-manipulation items-center gap-2 rounded-md px-2 text-left text-xs text-white outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-inset";

function titleOf({ display, description, objective_type }: ObjectiveFormValues): string {
    const type = OBJECTIVE_TYPES.find(({ value }) => value === objective_type)?.label ?? "";
    return display?.trim() || description.trim() || `${type} Objective`.trim();
}

/** With one thing to add, there's nothing to choose. */
function onlyKind(objective: ObjectiveFormValues): SpotKind | null {
    const kinds = kindsToAdd(objective);
    return kinds.length === 1 ? kinds[0] : null;
}

/** The same block as on the map. */
function Badge({ children }: { children: React.ReactNode }) {
    return (
        <span className="flex size-5 shrink-0 items-center justify-center border-2 border-[#594A00] bg-[#f0c534] font-minecraft-seven text-xs leading-none text-[#2b2100]">
            {children}
        </span>
    );
}

/** The top of every step after the list. */
function StepHeader({ title, subtitle, badge, onBack }: { title: string; subtitle: string; badge: React.ReactNode; onBack: () => void }) {
    return (
        <div className="flex items-center gap-2">
            <EditorButton size="icon" aria-label="Back to all spots" title="Back to all spots" onClick={onBack}>
                <ArrowLeftIcon weight="bold" />
            </EditorButton>
            <div className="min-w-0 flex-1">
                <DialogTitle className="truncate text-sm leading-5 font-bold text-white">{title}</DialogTitle>
                <p className="truncate text-xs leading-4 text-white/70">{subtitle}</p>
            </div>
            <span className="pr-1.5">
                <Badge>{badge}</Badge>
            </span>
        </div>
    );
}

function detailOf({ at, radius, dimension }: QuestSpot): string {
    const where = dimension === "minecraft:overworld" ? "" : dimensionLabel(dimension);
    if (!at) return "Not placed";
    return [where, radius ? `${radius} blocks` : ""].filter(Boolean).join(", ");
}

/** Every objective with its spots. */
function List({ draft, spots, onPick, onAdd }: SpotPanelProps) {
    return (
        <>
            <div className="px-2 pt-1.5 pb-1">
                <DialogTitle className="text-sm leading-5 font-bold text-white">Quest map</DialogTitle>
                <DialogDescription className="text-xs leading-4 text-white/70">Pick a spot here or on the map to edit it.</DialogDescription>
            </div>
            <div className="flex min-h-0 flex-col gap-1 overflow-y-auto overscroll-contain">
                {draft.objectives.map((objective, index) => (
                    <section key={objective.objective_id} aria-label={`Objective ${index + 1}`} className="shrink-0 rounded-lg bg-white/8 p-1">
                        <div className="flex h-8 items-center gap-2 px-1.5">
                            <Badge>{index + 1}</Badge>
                            <h3 className="min-w-0 flex-1 truncate text-xs leading-4 font-bold text-white" title={titleOf(objective)}>
                                {titleOf(objective)}
                            </h3>
                        </div>
                        {spots
                            .filter((spot) => spot.objective === index)
                            .map((spot) => {
                                const SpotIcon = KINDS[spot.kind].icon;
                                return (
                                    <button key={spot.id} type="button" onClick={() => onPick(spot.id)} className={cn(ROW, "h-8 pointer-coarse:h-11")}>
                                        <SpotIcon weight="bold" className="mx-0.5 size-3.5 shrink-0 text-amber-300" />
                                        <span className="min-w-0 flex-1 truncate">{spot.name}</span>
                                        <span className={cn("shrink-0", spot.at ? "text-white/60" : "font-bold text-amber-300")}>{detailOf(spot)}</span>
                                        <CaretRightIcon weight="bold" className="size-3 shrink-0 text-white/50" />
                                    </button>
                                );
                            })}
                        <button
                            type="button"
                            aria-label={`Add a spot to objective ${index + 1}`}
                            onClick={() => onAdd({ objective: index, kind: onlyKind(objective) })}
                            className={cn(ROW, "h-8 text-white/70 hover:text-white pointer-coarse:h-11")}
                        >
                            <PlusIcon weight="bold" className="mx-0.5 size-3.5 shrink-0" />
                            Add
                        </button>
                    </section>
                ))}
            </div>
            <EditorButton onClick={() => onAdd({ objective: null, kind: "visit" })} className="h-9 shrink-0 gap-1.5 pointer-coarse:h-11">
                <PlusIcon weight="bold" className="size-3.5" />
                Add {LOCATE} Objective
            </EditorButton>
        </>
    );
}

/** What to add to an objective. */
function ChooseKind({ draft, index, onAdd }: SpotPanelProps & { index: number }) {
    const objective = draft.objectives[index];
    return (
        <>
            <StepHeader title="Add" subtitle={`To ${titleOf(objective)}`} badge={index + 1} onBack={() => onAdd(null)} />
            <DialogDescription className="sr-only">Choose what to add.</DialogDescription>
            <div className="flex flex-col gap-1">
                {kindsToAdd(objective).map((kind) => {
                    const { label, icon: KindIcon, info } = KINDS[kind];
                    return (
                        <button key={kind} type="button" onClick={() => onAdd({ objective: index, kind })} className={cn(ROW, "gap-3 rounded-lg bg-white/8 px-3 py-2.5 hover:bg-white/15")}>
                            <KindIcon weight="bold" className="size-4 shrink-0 text-amber-300" />
                            <span className="flex min-w-0 flex-col">
                                <span className="text-sm leading-5 font-bold">{label}</span>
                                <span className="leading-4 text-white/70">{info}</span>
                            </span>
                        </button>
                    );
                })}
            </div>
        </>
    );
}

function StepHint() {
    return (
        <DialogDescription role="status" className="px-1.5 text-xs leading-4 text-pretty text-white/80">
            <SpotHint />
        </DialogDescription>
    );
}

/** The new spot waits for a click on the map. */
function PlaceNew({ draft, adding, kind, onAdd }: SpotPanelProps & { kind: SpotKind }) {
    const objective = adding?.objective ?? null;
    return (
        <>
            <StepHeader
                title={KINDS[kind].label}
                subtitle={objective === null ? "In a new objective" : `In ${titleOf(draft.objectives[objective])}`}
                badge={(objective ?? draft.objectives.length) + 1}
                // One step back, if there was something to choose
                onBack={() => onAdd(objective === null || onlyKind(draft.objectives[objective]) ? null : { objective, kind: null })}
            />
            <StepHint />
            <SpotNumbers wide />
        </>
    );
}

/** Everything about one spot. */
function EditSpot({ draft, spot, addedId, isMoving, onPick, onMove, onDescribe, onRemove }: SpotPanelProps & { spot: QuestSpot }) {
    const { id, kind, objective, at } = spot;
    const value = draft.objectives[objective];
    const target = kind === "visit" ? value.targets[Number(/targets\[(\d+)\]$/.exec(id)?.[1])] : undefined;
    const canRemove = canRemoveSpot(draft, spot);
    return (
        <div
            className="contents"
            onKeyDown={(event) => {
                if (event.key !== "Enter" || !(event.target instanceof HTMLInputElement)) return;
                event.preventDefault();
                onPick(null);
            }}
        >
            <StepHeader title={KINDS[kind].label} subtitle={`In ${titleOf(value)}`} badge={objective + 1} onBack={() => onPick(null)} />
            {target?.target_type === "visit" && (
                <label className="flex h-9 items-center gap-2 rounded-lg bg-white/10 pl-2.5 text-xs text-white/70 focus-within:bg-white/15 focus-within:ring-2 focus-within:ring-white/70 pointer-coarse:h-11">
                    {LOCATE}
                    <input
                        type="text"
                        // Without it, players don't know what to look for. So it's next after placing a new one
                        autoFocus={addedId === id}
                        placeholder="the old windmill"
                        value={target.helper_text ?? ""}
                        onChange={(event) => onDescribe(spot, event.target.value)}
                        autoComplete="off"
                        className="h-full min-w-0 flex-1 bg-transparent pr-2.5 text-sm text-white outline-none select-text placeholder:text-white/50 pointer-coarse:text-base"
                    />
                </label>
            )}
            <SpotNumbers wide />
            <StepHint />
            <div className="grid grid-cols-2 gap-1">
                <EditorButton
                    aria-pressed={isMoving || !at}
                    disabled={!at}
                    onClick={() => onMove(!isMoving)}
                    className="h-9 min-w-0 gap-1.5 px-0 has-[>svg]:px-0 pointer-coarse:h-11"
                >
                    <CrosshairIcon weight="bold" className="size-3.5" />
                    Click to move
                </EditorButton>
                <EditorButton disabled={!canRemove} onClick={() => onRemove(spot)} className="h-9 min-w-0 gap-1.5 px-0 has-[>svg]:px-0 pointer-coarse:h-11">
                    <TrashIcon weight="bold" className="size-3.5" />
                    Remove
                </EditorButton>
            </div>
            {!canRemove && <p className="px-1.5 pb-1 text-xs leading-4 text-white/60">It's the objective's only target. Remove the objective in the form.</p>}
        </div>
    );
}

function Step(props: SpotPanelProps) {
    const { adding, active } = props;
    if (adding?.kind) return <PlaceNew {...props} kind={adding.kind} />;
    if (adding && adding.objective !== null) return <ChooseKind {...props} index={adding.objective} />;
    if (active) return <EditSpot key={active.id} {...props} spot={active} />;
    return <List {...props} />;
}

/** The quest's spots over the map, one step at a time: the list, one spot, or a new one. */
export function SpotPanel(props: SpotPanelProps) {
    return (
        <div className="@container pointer-events-none absolute inset-0 z-10">
            <EditorPanel
                role="group"
                aria-label="Spots in this quest"
                // Like the panel of a region: under the control bar, and under the dock where that's there too
                className="pointer-events-auto absolute inset-x-2.5 bottom-2.5 max-h-[42%] flex-col gap-1.5 overflow-y-auto bg-background/80 p-1.5 shadow-xl @xl:top-[118px] @xl:right-auto @xl:bottom-auto @xl:max-h-[calc(100%-128px)] @xl:w-[280px] @4xl:top-[64px] @4xl:max-h-[calc(100%-74px)]"
            >
                <Step {...props} />
            </EditorPanel>
        </div>
    );
}
