import { createContext, useContext, type ReactNode } from "react";

/**
 * A spot already placed elsewhere in the form (another objective's target,
 * a location customization, a waypoint), shown faded on the map picker for reference.
 */
export interface MapReference {
    x: number;
    z: number;
    /** Horizontal radius; 0 for a single block such as a waypoint. */
    radius: number;
    /** Minecraft dimension id, e.g. minecraft:overworld. */
    dimension: string;
    /** Short description, e.g. "Objective 2 · Waypoint". */
    label: string;
}

interface AreaLike {
    coordinates?: ArrayLike<number | null | undefined> | null;
    horizontal_radius?: number | null;
}

const MapReferencesContext = createContext<MapReference[]>([]);

function MapReferencesProvider({ references, children }: { references: MapReference[]; children: ReactNode }) {
    return <MapReferencesContext.Provider value={references}>{children}</MapReferencesContext.Provider>;
}

function useMapReferences(): MapReference[] {
    return useContext(MapReferencesContext);
}

const OVERWORLD = "minecraft:overworld";

function toReference(area: AreaLike | null | undefined, label: string, dimension = OVERWORLD, point = false): MapReference | null {
    const x = Number(area?.coordinates?.[0]);
    const z = Number(area?.coordinates?.[2]);
    if (area?.coordinates?.[0] == null || area?.coordinates?.[2] == null || !Number.isFinite(x) || !Number.isFinite(z)) return null;
    const radius = point ? 0 : Number(area.horizontal_radius);
    return { x, z, radius: Number.isFinite(radius) && radius > 0 ? radius : 0, dimension, label };
}

interface ObjectiveLike {
    targets?: ReadonlyArray<AreaLike & { target_type?: string; helper_text?: string | null }> | null;
    customizations?: {
        location?: AreaLike | { locations?: ReadonlyArray<AreaLike> | null } | null;
        waypoint?: { waypoints?: ReadonlyArray<AreaLike & { dimension?: string | null }> | null } | null;
    } | null;
}

/** Every placed point and area in a list of objectives. `prefix` names each objective, e.g. "Objective 2". */
function collectObjectiveReferences(objectives: ReadonlyArray<ObjectiveLike>, prefix?: (index: number) => string): MapReference[] {
    const references: MapReference[] = [];
    const push = (reference: MapReference | null) => reference && references.push(reference);

    objectives.forEach((objective, index) => {
        const name = (what: string) => (prefix ? `${prefix(index)} · ${what}` : what);

        objective.targets?.forEach((target) => {
            if (target.target_type !== "visit") return;
            push(toReference(target, name(target.helper_text?.trim() || "Visit")));
        });

        const location = objective.customizations?.location;
        if (location && "locations" in location) {
            location.locations?.forEach((area) => push(toReference(area, name("Location"))));
        } else if (location) {
            push(toReference(location as AreaLike, name("Location")));
        }

        objective.customizations?.waypoint?.waypoints?.forEach((waypoint) =>
            push(toReference(waypoint, name("Waypoint"), waypoint.dimension ?? OVERWORLD, true)),
        );
    });

    return references;
}

export { MapReferencesProvider, useMapReferences, collectObjectiveReferences };
