import type { Toggle } from "@/components/features/map/types";

/** What a visitor chooses. Names, icons and descriptions always come from the config. */
type SavedToggle = Pick<Toggle, "id" | "visible">;

/** Applies saved choices to the defaults, so entries added or restyled in an update still show up. */
export function mergeToggles(defaults: Toggle[], saved: unknown): Toggle[] {
    if (!Array.isArray(saved)) return defaults;

    return defaults.map((toggle) => {
        const match = saved.find((entry: SavedToggle | null) => entry?.id === toggle.id) as SavedToggle | undefined;
        return match ? { ...toggle, visible: match.visible ?? toggle.visible } : toggle;
    });
}

export function toSavedToggles(toggles: Toggle[]): SavedToggle[] {
    return toggles.map(({ id, visible }) => ({ id, visible }));
}
