/** Ticks in a Minecraft day. It starts at sunrise, so 0 is 6:00 and 6000 is noon. */
export const DAY = 24000;
export const NOON = 6000;
const MIDNIGHT = 18000;

/** The light at one moment. */
export interface Sky {
    /** The ground's colours are multiplied by this: white leaves them as they are. */
    tint: readonly [number, number, number];
    /** How bright the lights of builds are, 0 to 1. */
    lights: number;
}

const NIGHT: Sky = { tint: [46, 58, 112], lights: 1 };
const PLAIN: Sky = { tint: [255, 255, 255], lights: 0 };

/** The sky through the day, in order. In between, one flows into the next. */
const MOMENTS: readonly (Sky & { at: number })[] = [
    { at: 0, tint: [255, 206, 180], lights: 0.12 },
    { at: 900, tint: [255, 236, 214], lights: 0 },
    { at: 2000, ...PLAIN },
    { at: 10200, ...PLAIN },
    { at: 11500, tint: [255, 228, 192], lights: 0 },
    { at: 12500, tint: [255, 184, 160], lights: 0.3 },
    { at: 13200, tint: [158, 128, 166], lights: 0.65 },
    { at: 14200, ...NIGHT },
    { at: 21800, ...NIGHT },
    { at: 22900, tint: [132, 118, 162], lights: 0.6 },
    { at: 23500, tint: [232, 172, 172], lights: 0.35 },
    { at: DAY, tint: [255, 206, 180], lights: 0.12 },
];

/** Any number of ticks as a time of day, 0 to 23999. */
export const timeOf = (ticks: number) => ((ticks % DAY) + DAY) % DAY;

/** The ticks from one time to another the short way round, so also over midnight. */
export function ticksBetween(from: number, to: number) {
    return timeOf(to - from + DAY / 2) - DAY / 2;
}

export function skyAt(ticks: number): Sky {
    const time = timeOf(ticks);
    const next = MOMENTS.findIndex(({ at }) => at > time);
    const [from, to] = [MOMENTS[next - 1], MOMENTS[next]];
    const share = (time - from.at) / (to.at - from.at);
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

/** Ticks since midnight, which is where a clock starts. It also turns those back into the time. */
export const sinceMidnight = (time: number) => timeOf(time - MIDNIGHT);
export const fromMidnight = (ticks: number) => timeOf(ticks + MIDNIGHT);

/** The time on a clock, like 18:30. */
export function clockTime(time: number) {
    const minutes = Math.floor((sinceMidnight(time) / DAY) * 24 * 60);
    return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}
