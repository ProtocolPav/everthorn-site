import React from "react";

import { useDaylight } from "@/components/features/map/hooks/use-daylight.ts";
import { useEffects } from "@/components/features/map/hooks/use-effects.ts";
import { NOON } from "@/components/features/map/lib/daylight.ts";
import type { Weather } from "@/components/features/map/lib/weather.ts";

const STORAGE_KEY = "everthorn-map-sky";

/** Whether this visitor wants to see the sky. */
function savedChoice() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null")?.showsSky !== false;
    } catch {
        return true;
    }
}

/**
 * The time, weather and effects over the map. `live` runs by itself and follows the world, `test` starts there and can
 * be changed, and `plain` is always a clear noon without any sky.
 *
 * TODO: It never rains by itself until the API shares the weather (request 21 in docs/api/nexuscore-requests.md).
 */
export function useSky(builds: number[][], use: "live" | "test" | "plain") {
    const daylight = useDaylight(builds);
    const [weather, setWeather] = React.useState<Weather>("clear");
    const [isWanted, setWanted] = React.useState(savedChoice);
    const showsSky = use === "test" || (use === "live" && isWanted);
    const effects = useEffects(daylight, { weather, setWeather, showsSky });

    const latest = React.useRef(effects);
    latest.current = effects;
    React.useEffect(() => {
        if (!showsSky) return;
        latest.current.showToday();
        return () => {
            daylight.run(0);
            daylight.setTime(NOON);
        };
    }, [daylight, showsSky, use]);

    return {
        daylight,
        weather,
        setWeather,
        showsSky,
        effects,
        /** Only for visitors, and remembered in this browser. */
        toggleSky() {
            setWanted(!isWanted);
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify({ showsSky: !isWanted }));
            } catch (error) {
                console.error(`Failed to save ${STORAGE_KEY}:`, error);
            }
        },
    };
}

export type MapSky = ReturnType<typeof useSky>;
