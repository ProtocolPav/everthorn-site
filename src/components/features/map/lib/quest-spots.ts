import type { ObjectiveOut, ObjectiveProgressOut, QuestOut, QuestProgressOut } from "@/api/nexuscore/model";
import type { Place } from "@/components/features/map/lib/map-search.ts";
import type { Corner } from "@/components/features/map/types";
import { dimensionLayer } from "@/lib/dimensions.ts";

/** Somewhere a quest sends its player, exactly as the game tells them. */
export interface QuestSpot {
    /** Its marker on the map. */
    id: string;
    kind: "location" | "waypoint";
    layer: string;
    x: number;
    z: number;
    coordinates: [number, number, number];
    /** The area around it, in blocks. */
    radius: number | null;
}

/** The step of a quest that its player is on. Later steps stay a surprise. */
export interface ActiveQuest {
    id: number;
    title: string;
    type: string;
    endTime: string;
    task: string;
    done: number;
    needed: number;
    spots: QuestSpot[];
    /** What the quest says about places its player has to find. Not where they are: that can be a riddle. */
    clues: string[];
}

type Target = ObjectiveOut["targets"][number];

function countOf(target: Target, progress: ObjectiveProgressOut | undefined): number {
    const reached = progress?.target_progress.find(({ target_uuid }) => target_uuid === target.target_uuid)?.count ?? 0;
    return Math.min(reached, target.count);
}

/** The game shows it after the word "Locate". */
function capitalised(text: string): string | null {
    return text ? text[0].toUpperCase() + text.slice(1) : null;
}

/** Where a step sends its player. Locations and waypoints are shown in the game too, so they're exact. */
function spotsOf(questId: number, { objective_id, customizations }: ObjectiveOut): QuestSpot[] {
    const { location, waypoint } = customizations;
    const waypoints = waypoint?.waypoints ?? [];
    const id = (part: string) => `quest:${questId}:${objective_id}:${part}`;

    const spots = waypoints.map(({ coordinates, dimension }, i): QuestSpot => {
        const [x, , z] = coordinates;
        return { id: id(`waypoint-${i}`), kind: "waypoint", layer: dimensionLayer(dimension), x, z, coordinates, radius: null };
    });
    if (!location) return spots;
    const { coordinates, horizontal_radius: radius } = location;
    const [x, , z] = coordinates;
    // Locations don't say which dimension they are in (request 18 in docs/api/nexuscore-requests.md)
    return [{ id: id("location"), kind: "location", layer: spots[0]?.layer ?? "overworld", x, z, coordinates, radius }, ...spots];
}

/**
 * What a step says about the places to visit that are left. The API has their coordinates, but the map must not show them,
 * not even roughly: the game only gives the text, and "where the sun meets the sky" could be anywhere.
 * If quest makers can allow a rough area one day, it can be drawn here (request 19 in docs/api/nexuscore-requests.md).
 */
function cluesOf({ targets, logic, description }: ObjectiveOut, progress: ObjectiveProgressOut | undefined): string[] {
    const left = targets.flatMap((target) =>
        target.target_type === "visit" && countOf(target, progress) < target.count ? [capitalised(target.helper_text) ?? description] : [],
    );
    return [...new Set(logic === "sequential" ? left.slice(0, 1) : left)];
}

/** What a player is doing in a quest right now, or `null` when there's no step left. */
export function readQuest(quest: QuestOut, progress: QuestProgressOut): ActiveQuest | null {
    const steps = [...quest.objectives].sort((a, b) => a.order_index - b.order_index);
    const progressOf = (step: ObjectiveOut) => progress.objectives.find(({ objective_id }) => objective_id === step.objective_id);
    const step =
        steps.find((candidate) => progressOf(candidate)?.status === "active") ??
        // Accepted, but not started in the game yet
        steps.find((candidate) => (progressOf(candidate)?.status ?? "pending") === "pending");
    if (!step) return null;

    const reached = progressOf(step);
    const counts = step.targets.map((target) => countOf(target, reached));
    const isAnyOf = step.logic === "or";
    const needed = isAnyOf
        ? (step.target_count ?? Math.min(...step.targets.map(({ count }) => count)))
        : step.targets.reduce((sum, { count }) => sum + count, 0);
    const done = isAnyOf && !step.target_count ? Math.max(0, ...counts) : counts.reduce((sum, count) => sum + count, 0);
    return {
        id: quest.quest_id,
        title: quest.title,
        type: quest.quest_type,
        endTime: quest.end_time,
        task: step.description,
        done: Math.min(done, needed),
        needed,
        spots: spotsOf(quest.quest_id, step),
        clues: cluesOf(step, reached),
    };
}

/** The line around an area. */
export function areaOutline({ x, z }: QuestSpot, radius: number): Corner[] {
    return Array.from({ length: 72 }, (_, i) => {
        const angle = (i / 72) * Math.PI * 2;
        return [x + Math.cos(angle) * radius, z + Math.sin(angle) * radius];
    });
}

/** What a spot is called next to the quest's other ones. */
function spotName({ kind }: QuestSpot, index: number, spots: QuestSpot[]): string {
    if (kind === "location") return "Quest area";
    const waypoints = spots.filter((spot) => spot.kind === kind);
    return waypoints.length > 1 ? `Waypoint ${waypoints.indexOf(spots[index]) + 1}` : "Waypoint";
}

/** A quest's spots as places to go to. */
export function questPlaces({ title, spots, clues }: ActiveQuest): Place[] {
    const isAlone = spots.length === 1 && clues.length === 0;
    return spots.map((spot, i) => ({
        id: spot.id,
        name: isAlone ? title : spotName(spot, i, spots),
        aliases: [title],
        kind: "quests",
        layer: spot.layer,
        x: spot.x,
        z: spot.z,
        radius: spot.radius ?? undefined,
    }));
}
