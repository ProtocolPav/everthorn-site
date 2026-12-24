import { timeOf } from "@/components/features/map/lib/daylight.ts";
import { SEASONS, seasonOn, type SeasonId } from "@/components/features/map/lib/seasons.ts";

/** Something that comes to the same effect again and again: a flock, a firework. */
export interface Laps {
    /** How long one takes, with the pause after it. */
    seconds: number;
    /** How many there are at once. */
    slots: number;
    /** Where they come: anywhere in view, in a lit town in view, or in the middle of the view. */
    at: "view" | "town" | "middle";
}

export interface Effect {
    name: string;
    /** The time of day it can be seen, in ticks. It may go on past midnight. Without one, always. */
    during?: readonly [number, number];
    /** Blocks per px: from how close up to how far away it can be seen. */
    zoom?: readonly [number, number];
    laps?: Laps;
    /** It reads where the towns are. */
    needsTowns?: boolean;
    /** It moves fast, so it needs as many frames as rain. */
    isFast?: boolean;
    /** It also makes sense without moving, for visitors who prefer that. */
    standsStill?: boolean;
    /** A good time to try it out. */
    tryAt: number;
}

const NIGHT = [13000, 23200] as const;

export const EFFECTS = {
    bats: { name: "Bats", during: NIGHT, laps: { seconds: 17, slots: 2, at: "view" }, isFast: true, tryAt: 18000 },
    purpleFog: { name: "Purple fog", during: NIGHT, standsStill: true, tryAt: 18000 },
    sleigh: { name: "Sleigh", during: NIGHT, laps: { seconds: 40, slots: 1, at: "middle" }, isFast: true, tryAt: 18000 },
    pastelClouds: { name: "Pastel clouds", zoom: [1, 99], standsStill: true, tryAt: 6000 },
    eggs: { name: "Hidden eggs", zoom: [0, 0.6], standsStill: true, tryAt: 6000 },
} as const satisfies Record<string, Effect>;

export type EffectId = keyof typeof EFFECTS;
export const EFFECT_IDS = Object.keys(EFFECTS) as EffectId[];

export const effectOf = (id: EffectId): Effect => EFFECTS[id];

export function isEffect(value: unknown): value is EffectId {
    return typeof value === "string" && Object.hasOwn(EFFECTS, value);
}

/** Whether an effect can be seen at this time of day. */
export function isTimeFor(id: EffectId, ticks: number) {
    const { during } = effectOf(id);
    if (!during) return true;
    const [from, to] = during;
    return timeOf(ticks - from) < timeOf(to - from);
}

/** How much of an effect is seen from this far away, 0 to 1. It fades at both ends. */
export function seenFrom(id: EffectId, resolution: number) {
    const [near, far] = effectOf(id).zoom ?? [0, Infinity];
    const clamp = (value: number) => Math.min(1, Math.max(0, value));
    const [isFarEnough, isNearEnough] = [near === 0 ? 1 : clamp((resolution / near - 1) * 2.5), clamp((far * 1.4) / resolution - 1)];
    return Math.min(isFarEnough, far === Infinity ? 1 : isNearEnough * 2.5, 1);
}

/** What makes the sky special right now. */
export interface Moment {
    now: Date;
    /** The game's full time. */
    ticks: number;
}

/** The effects of this moment. Everybody gets the same ones. */
export function effectsAt({ now, ticks }: Moment): EffectId[] {
    const season = seasonOn(now);
    return (season ? seasonEffects(season, now) : []).filter((id) => isTimeFor(id, ticks));
}

function seasonEffects(season: SeasonId, now: Date): readonly EffectId[] {
    const { daily, onTheDay, isTheDay } = SEASONS[season];
    return isTheDay(now) ? [...daily, ...onTheDay] : daily;
}
