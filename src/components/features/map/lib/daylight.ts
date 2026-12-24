export type TimeOfDay = "day" | "dusk" | "night";

/** The light at one moment. */
export interface Sky {
    /** The ground's colours are multiplied by this: white leaves them as they are. */
    tint: [number, number, number];
    /** How bright the lights of builds are, 0 to 1. */
    lights: number;
}

export const SKIES: Record<TimeOfDay, Sky> = {
    day: { tint: [255, 255, 255], lights: 0 },
    dusk: { tint: [255, 188, 166], lights: 0.35 },
    night: { tint: [46, 58, 112], lights: 1 },
};

export function isTimeOfDay(value: unknown): value is TimeOfDay {
    return typeof value === "string" && Object.hasOwn(SKIES, value);
}

export function mixSkies(from: Sky, to: Sky, share: number): Sky {
    const mix = (a: number, b: number) => a + (b - a) * share;
    return {
        tint: [mix(from.tint[0], to.tint[0]), mix(from.tint[1], to.tint[1]), mix(from.tint[2], to.tint[2])],
        lights: mix(from.lights, to.lights),
    };
}

export function isPlainDay({ tint, lights }: Sky) {
    return lights === 0 && tint.every((part) => part === 255);
}

export const tintColour = ({ tint }: Sky) => `rgb(${tint.map(Math.round).join(" ")})`;

/** How brightly the lights shine themselves, 0 to 1: faintly up close, and clearly from afar, like cities from the sky. */
export function lampShine(resolution: number) {
    return Math.min(0.6, Math.max(0.1, 0.1 + 0.17 * Math.log2(resolution)));
}
