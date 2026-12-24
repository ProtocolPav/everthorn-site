import { createContext, useContext, type ReactNode } from "react";

/** A spot already placed elsewhere in the form, shown on the map picker for reference. */
export interface MapReference {
    x: number;
    z: number;
    /** Horizontal radius; 0 for a single block. */
    radius: number;
    /** Minecraft dimension id, e.g. minecraft:overworld. */
    dimension: string;
    /** Its name on the map. */
    label: string;
}

const MapReferencesContext = createContext<MapReference[]>([]);

export function MapReferencesProvider({ references, children }: { references: MapReference[]; children: ReactNode }) {
    return <MapReferencesContext.Provider value={references}>{children}</MapReferencesContext.Provider>;
}

export function useMapReferences(): MapReference[] {
    return useContext(MapReferencesContext);
}

interface AreaLike {
    coordinates?: ArrayLike<number | null | undefined> | null;
    horizontal_radius?: number | null;
    target_type?: string;
    helper_text?: string | null;
}

interface FormLike {
    targets?: ReadonlyArray<AreaLike> | null;
    customizations?: { location?: { locations?: ReadonlyArray<AreaLike> | null } | null } | null;
}

/** Every area placed in a form: the places to visit, and the locations to choose from. */
export function collectReferences({ targets, customizations }: FormLike): MapReference[] {
    const areas = [
        ...(targets ?? []).flatMap((area) => (area.target_type === "visit" ? [{ area, label: area.helper_text?.trim() || "Locate" }] : [])),
        ...(customizations?.location?.locations ?? []).map((area) => ({ area, label: "Location" })),
    ];
    return areas.flatMap(({ area: { coordinates, horizontal_radius }, label }) => {
        const [x, z] = [coordinates?.[0], coordinates?.[2]];
        if (!Number.isFinite(x) || !Number.isFinite(z)) return [];
        // Areas don't say which dimension they are in
        return [{ x: x!, z: z!, radius: Math.max(0, horizontal_radius || 0), dimension: "minecraft:overworld", label }];
    });
}
