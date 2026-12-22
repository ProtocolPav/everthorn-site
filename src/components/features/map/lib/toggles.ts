import type { Toggle } from "@/components/features/map/types";

/** What a visitor chooses. Names, icons and descriptions always come from the config. */
type SavedToggle = Pick<Toggle, "id" | "visible" | "label_visible">;

/** Applies saved choices to the defaults, so entries added or restyled in an update still show up. */
export function mergeToggles(defaults: Toggle[], saved: unknown): Toggle[] {
    if (!Array.isArray(saved)) return defaults;

    return defaults.map((toggle) => {
        const match = saved.find((entry: SavedToggle | null) => entry?.id === toggle.id) as SavedToggle | undefined;
        if (!match) return toggle;
        return {
            ...toggle,
            visible: match.visible ?? toggle.visible,
            // Entries without names on the map have no label to show
            ...(toggle.label_visible !== undefined && { label_visible: match.label_visible ?? toggle.label_visible }),
        };
    });
}

export function toSavedToggles(toggles: Toggle[]): SavedToggle[] {
    return toggles.map(({ id, visible, label_visible }) => ({ id, visible, label_visible }));
}
