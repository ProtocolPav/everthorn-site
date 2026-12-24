import { cloudsOf, dayOf } from "@/components/features/map/lib/days.ts";
import { timeOf } from "@/components/features/map/lib/daylight.ts";
import { hash } from "@/components/features/map/lib/noise.ts";
import { SEASONS, seasonOn, type SeasonId } from "@/components/features/map/lib/seasons.ts";
import { specialOn } from "@/components/features/map/lib/special-evenings.ts";
import type { Weather } from "@/components/features/map/lib/weather.ts";

/** Something that comes to the same effect again and again: a flock, a firework. */
export interface Laps {
    /** How long one takes, with the pause after it. */
    seconds: number;
    /** How many there are at once. */
    slots: number;
    /** Where they come: anywhere in view, in a lit town in view, or in the middle of the view. */
    at: "view" | "town" | "middle";
}

/** Another light over the whole world. */
export interface Mood {
    /** The ground's colours are multiplied by this. */
    tint: readonly [number, number, number];
    /** It comes with the dark, instead of being there all the time. */
    isNight?: boolean;
}

export interface Effect {
    name: string;
    /** The time of day it can be seen, in ticks. It may go on past midnight. Without one, always. */
    during?: readonly [number, number];
    /** It comes and goes slowly, over this many ticks at both ends of that time. */
    fades?: number;
    /** Blocks per px: from how close up to how far away it can be seen. */
    zoom?: readonly [number, number];
    laps?: Laps;
    mood?: Mood;
    /** It reads where the towns are. */
    needsTowns?: boolean;
    /** It moves fast, so it needs as many frames as rain. */
    isFast?: boolean;
    /** It also makes sense without moving, for visitors who prefer that. */
    standsStill?: boolean;
    /** The only weather it comes with. */
    weather?: Weather;
    /** A good time to try it out. */
    tryAt: number;
}

const NIGHT = [13000, 23200] as const;
const DAYTIME = [500, 12000] as const;
const RAINBOW_MS = 5 * 60_000;

export const EFFECTS = {
    bats: { name: "Bats", during: NIGHT, laps: { seconds: 17, slots: 2, at: "view" }, isFast: true, tryAt: 18000 },
    purpleFog: { name: "Purple fog", during: NIGHT, standsStill: true, tryAt: 18000 },
    sleigh: { name: "Sleigh", during: NIGHT, laps: { seconds: 40, slots: 1, at: "middle" }, isFast: true, tryAt: 18000 },
    pastelClouds: { name: "Pastel clouds", zoom: [1, 99], standsStill: true, tryAt: 6000 },
    eggs: { name: "Hidden eggs", zoom: [0, 0.6], standsStill: true, tryAt: 6000 },
    aurora: { name: "Aurora", during: NIGHT, standsStill: true, tryAt: 18000 },
    shootingStars: { name: "Shooting stars", during: NIGHT, laps: { seconds: 7, slots: 2, at: "view" }, isFast: true, tryAt: 18000 },
    goldenHour: { name: "Golden hour", during: [10400, 13000], mood: { tint: [255, 196, 104] }, needsTowns: true, standsStill: true, tryAt: 11700 },
    partyParrot: { name: "Party parrot", during: [500, 12000], laps: { seconds: 19, slots: 1, at: "view" }, isFast: true, tryAt: 6000 },
    slimeRain: { name: "Slime rain", isFast: true, tryAt: 6000 },
    chickenRain: { name: "Chicken rain", isFast: true, tryAt: 6000 },
    upsideDownRain: { name: "Upside-down rain", isFast: true, tryAt: 6000 },
    disco: { name: "Disco night", during: NIGHT, needsTowns: true, tryAt: 18000 },
    giantCat: { name: "Giant cat", during: [500, 12000], laps: { seconds: 48, slots: 1, at: "middle" }, tryAt: 6000 },
    cloudShapes: { name: "Cloud shapes", during: [500, 12000], zoom: [1, 99], standsStill: true, tryAt: 6000 },
    meteors: { name: "Meteor night", during: NIGHT, laps: { seconds: 26, slots: 2, at: "view" }, isFast: true, tryAt: 18000 },
    enderNight: { name: "Ender night", during: NIGHT, mood: { tint: [92, 54, 158], isNight: true }, tryAt: 18000 },
    sculkNight: { name: "Sculk night", during: NIGHT, mood: { tint: [34, 84, 100], isNight: true }, standsStill: true, tryAt: 18000 },
    fireworks: { name: "Fireworks", during: NIGHT, laps: { seconds: 3.5, slots: 5, at: "town" }, needsTowns: true, isFast: true, tryAt: 18000 },
    everthornShow: { name: "Everthorn fireworks", during: NIGHT, laps: { seconds: 7, slots: 1, at: "town" }, needsTowns: true, isFast: true, tryAt: 18000 },
    chargedStorm: { name: "Charged storm", weather: "thunder", zoom: [0, 99], tryAt: 6000 },
    morningFog: { name: "Morning fog", during: [22600, 5600], fades: 3400, standsStill: true, tryAt: 2000 },
    rainbow: { name: "Rainbow", during: DAYTIME, laps: { seconds: 70, slots: 1, at: "middle" }, tryAt: 6000 },
    fireflies: { name: "Fireflies", during: NIGHT, zoom: [0, 1], tryAt: 18000 },
    petals: { name: "Cherry petals", during: DAYTIME, zoom: [0, 1.6], tryAt: 6000 },
    easterPetals: { name: "Easter petals", during: DAYTIME, zoom: [0, 1.6], tryAt: 6000 },
    birds: { name: "Birds", during: DAYTIME, zoom: [1, 99], laps: { seconds: 45, slots: 1, at: "view" }, isFast: true, tryAt: 6000 },
    // These two also change the game, so only the server decides when they come (request 21 in docs/api/nexuscore-requests.md)
    bloodMoon: { name: "Blood moon", during: NIGHT, mood: { tint: [168, 30, 34], isNight: true }, needsTowns: true, standsStill: true, tryAt: 18000 },
    solarEclipse: { name: "Solar eclipse", during: DAYTIME, laps: { seconds: 90, slots: 1, at: "middle" }, needsTowns: true, tryAt: 6000 },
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

/** How much of an effect there is at this time of day, 0 to 1. */
export function strengthAt(id: EffectId, ticks: number) {
    const { during, fades } = effectOf(id);
    if (!during || !fades) return 1;
    const [passed, long] = [timeOf(ticks - during[0]), timeOf(during[1] - during[0])];
    return Math.max(0, Math.min(1, passed / fades, (long - passed) / fades));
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
    weather: Weather;
    /** When it stopped raining, if somebody saw that. */
    dryAt?: Date | null;
}

/** A part of all days or nights, always the same ones. Each `use` picks others. */
const isLucky = (day: number, share: number, use: number) => hash(day % 9973, use) < share;

/** The effects of this moment. Everybody gets the same ones. */
export function effectsAt(moment: Moment): EffectId[] {
    const { now, ticks } = moment;
    const season = seasonOn(now);
    return [...(season ? seasonEffects(season, now) : []), ...moods(moment), ...nature(moment), ...special(now)].filter((id) => isTimeFor(id, ticks));
}

/** Belongs to the world, so it comes often and stays small. */
function nature({ now, ticks, weather, dryAt }: Moment): EffectId[] {
    if (weather !== "clear") return [];
    const day = dayOf(ticks);
    const all: EffectId[] = ["petals"];
    // Fog begins before the day does
    if (isLucky(dayOf(ticks + 2000), 0.3, 21)) all.push("morningFog");
    if (isLucky(day, 0.5, 22)) all.push("birds");
    if (isLucky(day, 0.6, 23)) all.push("fireflies");
    if (dryAt && now.getTime() - dryAt.getTime() < RAINBOW_MS) all.push("rainbow");
    return all;
}

function special(now: Date): EffectId[] {
    const id = specialOn(now);
    return id ? [id] : [];
}

/** Small ones, a few times on every real day. That has 72 days of the game. */
function moods({ ticks, weather }: Moment): EffectId[] {
    const day = dayOf(ticks);
    if (weather === "thunder" && isLucky(day, 0.2, 14)) return ["chargedStorm"];
    if (weather !== "clear") return [];
    const all: EffectId[] = [];
    if (isLucky(day, 0.14, 11) && cloudsOf(day) === "clear") all.push("aurora");
    if (isLucky(day, 0.06, 12)) all.push("shootingStars");
    if (isLucky(day, 0.05, 13)) all.push("goldenHour");
    return all;
}

function seasonEffects(season: SeasonId, now: Date): readonly EffectId[] {
    const { daily, onTheDay, isTheDay } = SEASONS[season];
    return isTheDay(now) ? [...daily, ...onTheDay] : daily;
}
