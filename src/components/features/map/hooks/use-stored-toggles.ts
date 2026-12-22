import React from "react";

import { mergeToggles, toSavedToggles } from "@/components/features/map/lib/toggles.ts";
import type { Toggle } from "@/components/features/map/types";

/** Map toggles that are remembered in this browser, or only while the map is open without a `storageKey`. */
export function useStoredToggles(storageKey: string | null, defaults: Toggle[]) {
    const [toggles, setToggles] = React.useState<Toggle[]>(() => {
        if (!storageKey) return defaults;
        try {
            const saved = localStorage.getItem(storageKey);
            return saved ? mergeToggles(defaults, JSON.parse(saved)) : defaults;
        } catch (error) {
            console.error(`Failed to load ${storageKey}:`, error);
            return defaults;
        }
    });

    React.useEffect(() => {
        if (!storageKey) return;
        try {
            localStorage.setItem(storageKey, JSON.stringify(toSavedToggles(toggles)));
        } catch (error) {
            console.error(`Failed to save ${storageKey}:`, error);
        }
    }, [storageKey, toggles]);

    return [toggles, setToggles] as const;
}
