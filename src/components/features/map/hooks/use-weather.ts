import React from "react";

import { isWeather, type Weather } from "@/components/features/map/lib/weather.ts";

const STORAGE_KEY = "everthorn-map-sky";

export interface SavedSky {
    weather: Weather;
    /** Whether clouds, rain and lightning are drawn over the land. */
    showsSky: boolean;
    /** Stars past the border, at night. */
    showsStars: boolean;
}

const DEFAULT_SKY: SavedSky = { weather: "clear", showsSky: true, showsStars: true };

function savedSky(): SavedSky {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
        return {
            weather: isWeather(saved?.weather) ? saved.weather : DEFAULT_SKY.weather,
            showsSky: saved?.showsSky !== false,
            showsStars: saved?.showsStars !== false,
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
        setWeather: (weather: Weather) => setSky((current) => ({ ...current, weather, showsSky: true })),
        toggle: (part: "showsSky" | "showsStars") => setSky((current) => ({ ...current, [part]: !current[part] })),
    };
}
