import React from "react";

import { isWeather, type Weather } from "@/components/features/map/lib/weather.ts";

const STORAGE_KEY = "everthorn-map-sky";

interface SavedSky {
    weather: Weather;
    /** Whether clouds, rain and lightning are drawn over the land. */
    showsSky: boolean;
}

const DEFAULT_SKY: SavedSky = { weather: "clear", showsSky: true };

function savedSky(): SavedSky {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
        return {
            weather: isWeather(saved?.weather) ? saved.weather : DEFAULT_SKY.weather,
            showsSky: typeof saved?.showsSky === "boolean" ? saved.showsSky : DEFAULT_SKY.showsSky,
        };
    } catch {
        return DEFAULT_SKY;
    }
}

/**
 * The weather on the map, and whether to show it.
 *
 * TODO: The visitor picks the weather only until the API shares the live world's (request 20 in
 * docs/api/nexuscore-requests.md). Then use that here, and keep only the choice to hide the sky.
 */
export function useWeather() {
    const [sky, setSky] = React.useState(savedSky);

    React.useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(sky));
        } catch (error) {
            console.error(`Failed to save ${STORAGE_KEY}:`, error);
        }
    }, [sky]);

    return {
        ...sky,
        // Picking a weather is a wish to see it
        setWeather: (weather: Weather) => setSky({ weather, showsSky: true }),
        toggleSky: () => setSky((current) => ({ ...current, showsSky: !current.showsSky })),
    };
}
