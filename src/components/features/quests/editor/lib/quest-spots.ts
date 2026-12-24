import { CUSTOMIZATIONS } from "@/components/features/quests/config/customization-options.ts";
import { TARGET_DEFAULTS } from "@/components/features/quests/config/target-options.ts";
import { createObjective } from "@/components/features/quests/editor/lib/create-objective.ts";
import type { ObjectiveFormValues } from "@/components/features/quests/schemas/quest-form.tsx";
import { ANY_HEIGHT_RADIUS, applyMapArea, type Coordinates } from "@/lib/coordinates.ts";

/** A target to locate, the location that an objective requires, or a waypoint. */
export type SpotKind = "visit" | "location" | "waypoint";

/** Somewhere in the world that a quest uses. */
export interface QuestSpot {
    /** Where it is in the form, like `objectives[0].targets[1]`. */
    id: string;
    /** The index of its objective. */
    objective: number;
    kind: SpotKind;
    name: string;
    /** `null` when it hasn't been placed yet. */
    at: { x: number; z: number } | null;
    y?: number;
    /** `null` for a waypoint. */
    radius: number | null;
    dimension: string;
}

/** The quest while it's edited on the map. */
export interface QuestDraft {
    objectives: ObjectiveFormValues[];
    /** Where areas were placed, by id. The form can't keep it (request 18 in docs/api/nexuscore-requests.md). */
    dimensions: Record<string, string>;
}

export interface SpotPlace {
    x: number;
    y: number;
    z: number;
    radius: number;
    dimension: string;
}

const OVERWORLD = "minecraft:overworld";

/** A blank one starts at 0, 0, 0, under the bedrock of spawn, so that means it has no place yet. */
function readCoordinates(coordinates: ArrayLike<unknown> | null | undefined): Pick<QuestSpot, "at" | "y"> {
    const [x, y, z] = [0, 1, 2].map((i) => coordinates?.[i]).map((value) => (typeof value === "number" && Number.isFinite(value) ? value : undefined));
    if (x === 0 && y === 0 && z === 0) return { at: null };
    return { at: x === undefined || z === undefined ? null : { x, z }, y };
}

/** Every spot of one objective, in the order of the form. */
function readObjective({ targets, customizations }: ObjectiveFormValues, objective: number, dimensions: QuestDraft["dimensions"]): QuestSpot[] {
    const path = `objectives[${objective}]`;
    const waypoints = customizations?.waypoint?.waypoints ?? [];
    const area = (id: string, kind: SpotKind, name: string, value: { coordinates: Coordinates; horizontal_radius: number }): QuestSpot => ({
        id,
        objective,
        kind,
        name,
        ...readCoordinates(value.coordinates),
        radius: value.horizontal_radius || 0,
        // Most likely where its waypoint is
        dimension: dimensions[id] ?? waypoints[0]?.dimension ?? OVERWORLD,
    });
    const location = customizations?.location;
    return [
        ...targets.flatMap((target, i) =>
            target.target_type === "visit" ? [area(`${path}.targets[${i}]`, "visit", target.helper_text?.trim() || "Locate", target)] : [],
        ),
        ...(location ? [area(`${path}.customizations.location`, "location", CUSTOMIZATIONS.location.display, location)] : []),
        ...waypoints.map(
            ({ coordinates, dimension }, i): QuestSpot => ({
                id: `${path}.customizations.waypoint.waypoints[${i}]`,
                objective,
                kind: "waypoint",
                name: waypoints.length > 1 ? `Waypoint ${i + 1}` : "Waypoint",
                ...readCoordinates(coordinates),
                radius: null,
                dimension: dimension || OVERWORLD,
            }),
        ),
    ];
}

export function readSpots({ objectives, dimensions }: QuestDraft): QuestSpot[] {
    return objectives.flatMap((objective, i) => readObjective(objective, i, dimensions));
}

function changeObjective(objectives: ObjectiveFormValues[], index: number, change: (objective: ObjectiveFormValues) => ObjectiveFormValues) {
    return objectives.map((objective, i) => (i === index ? change(objective) : objective));
}

function indexOf(id: string): number {
    return Number(/\[(\d+)\]$/.exec(id)?.[1]);
}

/** Puts a spot somewhere else. */
export function placeSpot({ objectives, dimensions }: QuestDraft, { id, kind, objective }: QuestSpot, { x, y, z, radius, dimension }: SpotPlace): QuestDraft {
    const coordinates: Coordinates = [x, y, z];
    const next = changeObjective(objectives, objective, (value) => {
        const { targets, customizations } = value;
        if (kind === "visit") {
            const index = indexOf(id);
            return {
                ...value,
                targets: targets.map((target, i) =>
                    i === index && target.target_type === "visit" ? { ...applyMapArea(target, { x, z, radius }), coordinates } : target,
                ),
            };
        }
        if (kind === "location") {
            const { location } = customizations;
            return location ? { ...value, customizations: { ...customizations, location: { ...applyMapArea(location, { x, z, radius }), coordinates } } } : value;
        }
        const index = indexOf(id);
        const waypoints = (customizations.waypoint?.waypoints ?? []).map((waypoint, i) => (i === index ? { ...waypoint, coordinates, dimension } : waypoint));
        return { ...value, customizations: { ...customizations, waypoint: { waypoints } } };
    });
    return { objectives: next, dimensions: kind === "waypoint" ? dimensions : { ...dimensions, [id]: dimension } };
}

/** Which kinds an objective can get another one of. */
export function kindsToAdd({ objective_type, customizations }: ObjectiveFormValues): SpotKind[] {
    return [...(objective_type === "visit" ? (["visit"] as const) : []), ...(customizations?.location ? [] : (["location"] as const)), "waypoint"];
}

/** Adds a spot to an objective, or a new objective to find it (`null`). */
export function addSpot({ objectives, dimensions }: QuestDraft, objective: number | null, kind: SpotKind, place: SpotPlace): { draft: QuestDraft; id: string } {
    const coordinates: Coordinates = [place.x, place.y, place.z];
    const visit = () => ({ ...TARGET_DEFAULTS.visit(), coordinates, horizontal_radius: place.radius }) as ObjectiveFormValues["targets"][number];
    const index = objective ?? objectives.length;
    const path = `objectives[${index}]`;

    let id = `${path}.targets[0]`;
    let next: ObjectiveFormValues[];
    if (objective === null) {
        next = [...objectives, { ...createObjective(objectives, "visit"), targets: [visit()] }];
    } else {
        const { targets, customizations } = objectives[objective];
        const waypoints = customizations?.waypoint?.waypoints ?? [];
        if (kind === "visit") id = `${path}.targets[${targets.length}]`;
        else if (kind === "location") id = `${path}.customizations.location`;
        else id = `${path}.customizations.waypoint.waypoints[${waypoints.length}]`;
        next = changeObjective(objectives, objective, (value) => {
            if (kind === "visit") return { ...value, targets: [...targets, visit()] };
            const added =
                kind === "location"
                    ? { location: { coordinates, horizontal_radius: place.radius, vertical_radius: ANY_HEIGHT_RADIUS } }
                    : // Looks like the last one
                      { waypoint: { waypoints: [...waypoints, { coordinates, dimension: place.dimension, waypoint_type: waypoints.at(-1)?.waypoint_type ?? "star" }] } };
            return { ...value, customizations: { ...customizations, ...added } };
        });
    }
    return { draft: { objectives: next, dimensions: kind === "waypoint" ? dimensions : { ...dimensions, [id]: place.dimension } }, id };
}

/** An objective needs at least one thing to do, so its only target can't be removed. */
export function canRemoveSpot({ objectives }: QuestDraft, { kind, objective }: QuestSpot): boolean {
    return kind !== "visit" || objectives[objective].targets.length > 1;
}

export function removeSpot({ objectives }: QuestDraft, { id, kind, objective }: QuestSpot): QuestDraft {
    const next = changeObjective(objectives, objective, (value) => {
        const { customizations } = value;
        if (kind === "visit") {
            const targets = value.targets.filter((_, i) => i !== indexOf(id));
            // The same as when it's removed in the form
            return targets.length > 1 ? { ...value, targets } : { ...value, targets, logic: "and", target_count: undefined };
        }
        if (kind === "location") return { ...value, customizations: { ...customizations, location: null } };
        const waypoints = (customizations.waypoint?.waypoints ?? []).filter((_, i) => i !== indexOf(id));
        return { ...value, customizations: { ...customizations, waypoint: waypoints.length > 0 ? { waypoints } : null } };
    });
    // The ids of the ones after it change
    return { objectives: next, dimensions: {} };
}

/** What players are told to find. */
export function describeSpot({ objectives, dimensions }: QuestDraft, { id, objective }: QuestSpot, helper_text: string): QuestDraft {
    const index = indexOf(id);
    const next = changeObjective(objectives, objective, (value) => ({
        ...value,
        targets: value.targets.map((target, i) => (i === index && target.target_type === "visit" ? { ...target, helper_text } : target)),
    }));
    return { objectives: next, dimensions };
}
