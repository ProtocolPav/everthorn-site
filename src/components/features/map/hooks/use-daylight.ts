import React from "react";
import { useQuery } from "@tanstack/react-query";

import { Daylight } from "@/components/features/map/core/daylight.ts";
import { DAY, NOON, skyAt } from "@/components/features/map/lib/daylight.ts";
import { CELLS, type Density } from "@/components/features/map/lib/light-map.ts";

const STORAGE_KEY = "everthorn-map-time";
/** A day in the game takes 20 minutes. Until the live time is known, this gives everybody the same day. */
const DAY_MS = 20 * 60 * 1000;

function savedTime() {
    try {
        const saved = Number.parseInt(localStorage.getItem(STORAGE_KEY) ?? "", 10);
        if (saved >= 0) return saved;
    } catch {
        // Then it's a new visitor, as far as we know
    }
    return Math.floor(Date.now() / DAY_MS) * DAY + NOON;
}

export function saveTime(time: number) {
    try {
        localStorage.setItem(STORAGE_KEY, String(time));
    } catch (error) {
        console.error(`Failed to save ${STORAGE_KEY}:`, error);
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

/** The picked time in ticks since the start of the world, also while it's being dragged. */
export function useTime(daylight: Daylight) {
    return React.useSyncExternalStore(daylight.subscribe, daylight.getTime, daylight.getTime);
}

/**
 * The time of day on the map. `builds` are lit up at night. The time itself lives in `Daylight`, so dragging it
 * doesn't render the whole map again.
 *
 * TODO: The visitor picks the time, and this browser remembers it, only until the API shares the live world's time
 * (request 17 in docs/api/nexuscore-requests.md). Then pass that to `daylight.setTime` here, and remove the slider.
 */
export function useDaylight(builds: number[][]) {
    const [daylight] = React.useState(() => new Daylight(savedTime()));
    React.useEffect(() => daylight.setBuilds(builds), [daylight, builds]);

    // Nobody needs them by day
    const hasLights = () => skyAt(daylight.getTime()).lights > 0;
    const isDark = React.useSyncExternalStore(daylight.subscribe, hasLights, hasLights);
    const { data: density } = useQuery({ queryKey: ["map-lights"], queryFn: loadDensity, enabled: isDark, staleTime: Infinity });
    React.useEffect(() => {
        if (density) daylight.setDensity(density);
    }, [daylight, density]);

    return daylight;
}
