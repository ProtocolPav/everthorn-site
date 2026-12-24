import type { PinUpdate, ProjectOut, ProjectUpdate } from "@/api/nexuscore/model";

/** Changed fields of one saved thing. */
export type PlaceChange =
    | { type: "pin"; id: number; changes: PinUpdate }
    | { type: "project"; id: number; changes: ProjectUpdate };

type Whereabouts = Pick<PinUpdate, "coordinates" | "dimension">;

function whereabouts({ coordinates, dimension }: Whereabouts): Whereabouts | null {
    if (coordinates === undefined && dimension === undefined) return null;
    return { ...(coordinates !== undefined && { coordinates }), ...(dimension !== undefined && { dimension }) };
}

/** A change to a pin. A project it stands for moves along, because they're one marker on the map. */
export function changePin(id: number, changes: PinUpdate, projects: ProjectOut[]): PlaceChange[] {
    const moved = whereabouts(changes);
    const linked = moved ? projects.filter((project) => project.pin_id === id) : [];
    return [
        { type: "pin", id, changes },
        ...linked.map(({ project_id }): PlaceChange => ({ type: "project", id: project_id, changes: { ...moved } })),
    ];
}

/** A change to a project. The pin that stands for it moves along, unless that pin is being changed for another. */
export function changeProject(project: Pick<ProjectOut, "project_id" | "pin_id">, changes: ProjectUpdate): PlaceChange[] {
    const moved = whereabouts(changes);
    const own: PlaceChange = { type: "project", id: project.project_id, changes };
    if (!moved || project.pin_id === null || changes.pin_id !== undefined) return [own];
    return [own, { type: "pin", id: project.pin_id, changes: { ...moved } }];
}

/** The fields of `next` that differ from `saved`. */
export function changedFields<T extends object>(saved: T, next: T): Partial<T> {
    const keys = Object.keys(next) as (keyof T)[];
    return Object.fromEntries(
        keys.filter((key) => JSON.stringify(saved[key]) !== JSON.stringify(next[key])).map((key) => [key, next[key]]),
    ) as Partial<T>;
}

/** What these fields were, to change them back. */
export function previousFields<C extends object>(saved: object, changes: C): C {
    return Object.fromEntries(Object.keys(changes).map((key) => [key, (saved as Record<string, unknown>)[key]])) as C;
}

/**
 * Saves changes in turn, and gives back what undoes them. If one fails, those before it are put back first, so a pin
 * and its project never end up apart.
 */
export async function saveAll<T>(changes: T[], save: (change: T) => Promise<T>): Promise<T[]> {
    const undo: T[] = [];
    try {
        for (const change of changes) undo.unshift(await save(change));
    } catch (error) {
        for (const change of undo) await save(change).catch(() => undefined);
        throw error;
    }
    return undo;
}
