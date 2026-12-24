export type Weather = "clear" | "rain" | "thunder";

/** What the weather does to the sky. Every part goes from 0 to 1, so one weather can flow into the next. */
export interface WeatherLook {
    /** How much of the sky has clouds. */
    cover: number;
    /** How much darker the ground is. */
    gloom: number;
    /** From white clouds to dark grey ones. */
    grey: number;
    rain: number;
    /** From even clouds to a few huge fronts with open sky between them. */
    storm: number;
}

export const WEATHER_LOOKS: Record<Weather, WeatherLook> = {
    clear: { cover: 0.27, gloom: 0, grey: 0, rain: 0, storm: 0 },
    rain: { cover: 0.4, gloom: 0.3, grey: 0.45, rain: 0.6, storm: 0 },
    thunder: { cover: 0.47, gloom: 0.5, grey: 1, rain: 1, storm: 1 },
};

/** Without any weather: other dimensions, and visitors who turned the sky off. */
export const NO_WEATHER: WeatherLook = { cover: 0, gloom: 0, grey: 0, rain: 0, storm: 0 };

export function isWeather(value: unknown): value is Weather {
    return typeof value === "string" && Object.hasOwn(WEATHER_LOOKS, value);
}

export function mixLooks(from: WeatherLook, to: WeatherLook, share: number): WeatherLook {
    const mix = (part: keyof WeatherLook) => from[part] + (to[part] - from[part]) * share;
    return { cover: mix("cover"), gloom: mix("gloom"), grey: mix("grey"), rain: mix("rain"), storm: mix("storm") };
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/**
 * How solid the clouds over the land are. From afar they're part of the view. Zooming in goes down through them, and
 * they're gone where one block is a pixel: there, people look at the land.
 */
export function cloudOpacity(resolution: number) {
    return 0.85 * clamp(Math.log2(resolution) / 1.5);
}

/** How dark the shadows of the clouds are. They go together with the clouds. */
export function shadowOpacity(resolution: number) {
    return 0.24 * clamp(Math.log2(resolution) / 1.5);
}

/** How fast clouds move, in blocks per second: about as fast on the screen at every zoom, but never racing over the land. */
export function windSpeed(resolution: number) {
    return Math.min(40, Math.max(1.5, resolution * 6));
}

/** Seconds between two strikes. Far enough apart that the flashes can never flicker. */
const STRIKE_GAP = { shortest: 3.5, longest: 9 };

export function nextStrikeIn(chance: number) {
    return STRIKE_GAP.shortest + (STRIKE_GAP.longest - STRIKE_GAP.shortest) * chance;
}

/** How long a strike can be seen, in seconds. */
export const STRIKE_SECONDS = 0.9;

/** How bright a strike is after some seconds, 0 to 1. It appears at once and dies down smoothly. */
export function strikeLight(age: number) {
    if (age < 0 || age >= STRIKE_SECONDS) return 0;
    return (1 - age / STRIKE_SECONDS) ** 3;
}
