import React from "react";
import { useQuery } from "@tanstack/react-query";

import { Daylight } from "@/components/features/map/core/daylight.ts";
import { DAY, NOON } from "@/components/features/map/lib/daylight.ts";
import { CELLS, type Density } from "@/components/features/map/lib/light-map.ts";

/** A day in the game takes 20 minutes. */
const DAY_MS = 20 * 60 * 1000;

/**
 * The time in the world, in ticks since it began.
 *
 * TODO: Until the API shares it (request 17 in docs/api/nexuscore-requests.md) this counts the days from the real date.
 * That's the same for every visitor, but not what players see.
 */
export const liveTicks = () => (Date.now() / DAY_MS) * DAY;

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

/** The time in ticks since the start of the world. Renders again with each step of it. */
export function useTime(daylight: Daylight) {
    return React.useSyncExternalStore(daylight.subscribe, daylight.getTime, daylight.getTime);
}

/**
 * The time of day on the map, at noon until something sets it. `builds` are lit up at night. The time itself lives in
 * `Daylight`, so it can run without rendering the whole map again.
 */
export function useDaylight(builds: number[][]) {
    const [daylight] = React.useState(() => new Daylight(NOON));
    React.useEffect(() => daylight.setBuilds(builds), [daylight, builds]);

    // By day, hardly anything needs them
    const needsTowns = React.useSyncExternalStore(daylight.subscribe, daylight.needsTowns, daylight.needsTowns);
    const { data: density } = useQuery({ queryKey: ["map-lights"], queryFn: loadDensity, enabled: needsTowns, staleTime: Infinity });
    React.useEffect(() => {
        if (density) daylight.setDensity(density);
    }, [daylight, density]);

    return daylight;
}
