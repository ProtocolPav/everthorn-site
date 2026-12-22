import React from "react";
import { useQuery } from "@tanstack/react-query";

import { Daylight } from "@/components/features/map/core/daylight.ts";
import { CELLS, type Density } from "@/components/features/map/lib/light-map.ts";
import { isTimeOfDay, type TimeOfDay } from "@/components/features/map/lib/daylight.ts";

const STORAGE_KEY = "everthorn-map-time";

function savedTime(): TimeOfDay {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        return isTimeOfDay(saved) ? saved : "day";
    } catch {
        return "day";
    }
}

async function loadDensity(): Promise<Density> {
    const image = new Image();
    image.src = "/map/lights.png";
    await image.decode();
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = [CELLS, CELLS];
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("Failed to read the lights");
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, CELLS, CELLS);
    const channel = (offset: number) => Uint8Array.from({ length: CELLS * CELLS }, (_, i) => data[i * 4 + offset]);
    return { wide: channel(0), fine: channel(1) };
}

/**
 * The time of day on the map. `builds` are lit up at night.
 *
 * TODO: The visitor picks the time, and this browser remembers it, only until the API shares the live world's time.
 * Then use that here, and remove the switcher (`TimePicker` in `layers-panel.tsx`).
 */
export function useDaylight(builds: number[][], remembers: boolean) {
    const [time, setTime] = React.useState<TimeOfDay>(() => (remembers ? savedTime() : "day"));
    const [daylight] = React.useState(() => new Daylight(time));

    React.useEffect(() => daylight.setBuilds(builds), [daylight, builds]);
    React.useEffect(() => {
        daylight.changeTo(time);
        if (!remembers) return;
        try {
            localStorage.setItem(STORAGE_KEY, time);
        } catch (error) {
            console.error(`Failed to save ${STORAGE_KEY}:`, error);
        }
    }, [daylight, time, remembers]);

    // Nobody needs them by day
    const isDark = time !== "day";
    const { data: density } = useQuery({ queryKey: ["map-lights"], queryFn: loadDensity, enabled: isDark, staleTime: Infinity });
    React.useEffect(() => {
        if (density) daylight.setDensity(density);
    }, [daylight, density]);

    return { time, setTime, daylight };
}
