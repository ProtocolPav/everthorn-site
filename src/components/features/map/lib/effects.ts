import { cloudsOf, dayOf } from "@/components/features/map/lib/days.ts";
import { timeOf } from "@/components/features/map/lib/daylight.ts";
import { hash } from "@/components/features/map/lib/noise.ts";
import { CAT, ECLIPSE, SLEIGH } from "@/components/features/map/lib/paths.ts";
import { SEASONS, seasonOn, type SeasonId } from "@/components/features/map/lib/seasons.ts";
import { specialOn } from "@/components/features/map/lib/special-evenings.ts";
import type { Weather } from "@/components/features/map/lib/weather.ts";

/** Something that comes to the same effect again and again: a flock, a firework. */
export interface Laps {
    /** How long one takes, with the pause after it. */
    seconds: number;
    /** How many there are at once. */
    slots: number;
    /** Where they come: anywhere in view, in a lit town in view, in the middle of the view, or on their way through the whole world. */
    at: "view" | "town" | "middle" | "path";
    /** It's as large as the view it came in asks for, and stays that large in the world. */
    keepsSize?: boolean;
}

/** Another light over the whole world, which comes with the dark. */
export interface Mood {
    /** The ground's colours are multiplied by this. */
    tint: readonly [number, number, number];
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
    /** It only does for this many seconds of each lap. */
    fastFor?: number;
    /** It also makes sense without moving, for visitors who prefer that. */
    standsStill?: boolean;
    /** A good time to try it out. */
    tryAt: number;
}

const NIGHT = [13000, 23200] as const;
const DAYTIME = [500, 12000] as const;
const RAINBOW_SECONDS = 5 * 60;

/** Something that draws attention only lasts for five minutes of a day or night. */
const FIVE_MINUTES = { day: [3000, 9000], night: [13800, 19800] } as const;

export const EFFECTS = {
    // Seasons
    bats: { name: "Bats", during: NIGHT, zoom: [0.1, 4], laps: { seconds: 26, slots: 1, at: "view" }, isFast: true, tryAt: 18000 },
    purpleFog: { name: "Purple fog", during: NIGHT, standsStill: true, tryAt: 18000 },
    sleigh: { name: "Sleigh", during: [14500, 14500 + SLEIGH.seconds * 20], zoom: [0.2, 12], laps: { seconds: SLEIGH.seconds, slots: 1, at: "path" }, tryAt: 14500 },
    pastelClouds: { name: "Pastel clouds", zoom: [1, 99], standsStill: true, tryAt: 6000 },
    eggs: { name: "Hidden eggs", zoom: [0, 2.2], standsStill: true, tryAt: 6000 },
    chickenRain: { name: "Chicken rain", during: [4000, 8000], isFast: true, tryAt: 6000 },
    // Sky and nature
    aurora: { name: "Aurora", during: NIGHT, standsStill: true, tryAt: 18000 },
    shootingStars: { name: "Shooting stars", during: NIGHT, laps: { seconds: 7, slots: 2, at: "view", keepsSize: true }, isFast: true, tryAt: 18000 },
    morningFog: { name: "Morning fog", during: [22600, 5600], fades: 3400, standsStill: true, tryAt: 2000 },
    rainbow: { name: "Rainbow", during: DAYTIME, laps: { seconds: RAINBOW_SECONDS, slots: 1, at: "middle", keepsSize: true }, tryAt: 6000 },
    fireflies: { name: "Fireflies", during: NIGHT, zoom: [0, 1], tryAt: 18000 },
    petals: { name: "Petals", during: DAYTIME, zoom: [0, 5], tryAt: 6000 },
    birds: { name: "Birds", during: DAYTIME, zoom: [0.2, 5], laps: { seconds: 60, slots: 1, at: "view" }, isFast: true, tryAt: 6000 },
    // Special evenings
    partyParrot: { name: "Party parrot", during: FIVE_MINUTES.day, zoom: [0.2, 8], laps: { seconds: 44, slots: 1, at: "view" }, isFast: true, tryAt: 6000 },
    disco: { name: "Disco night", during: FIVE_MINUTES.night, needsTowns: true, tryAt: 18000 },
    giantCat: { name: "Giant cat", during: FIVE_MINUTES.day, zoom: [0.4, 99], laps: { seconds: CAT.seconds, slots: 1, at: "path" }, tryAt: 3000 },
    cloudShapes: { name: "Cloud shapes", during: DAYTIME, zoom: [1, 6], standsStill: true, tryAt: 6000 },
    meteors: { name: "Meteor shower", during: NIGHT, zoom: [0.15, 10], laps: { seconds: 44, slots: 2, at: "view" }, isFast: true, fastFor: 6, tryAt: 18000 },
    enderNight: { name: "Ender night", during: NIGHT, mood: { tint: [92, 54, 158] }, tryAt: 18000 },
    sculkNight: { name: "Sculk night", during: NIGHT, fades: 3500, mood: { tint: [34, 84, 100] }, standsStill: true, tryAt: 18000 },
    fireworks: { name: "Fireworks", during: NIGHT, zoom: [0.15, 8], laps: { seconds: 9, slots: 4, at: "town" }, needsTowns: true, isFast: true, tryAt: 18000 },
    // These two also change the game, so only the server decides when they come (request 21 in docs/api/nexuscore-requests.md)
    bloodMoon: { name: "Blood moon", during: NIGHT, mood: { tint: [168, 30, 34] }, needsTowns: true, standsStill: true, tryAt: 18000 },
    solarEclipse: { name: "Solar eclipse", during: [4200, 4200 + ECLIPSE.seconds * 20], laps: { seconds: ECLIPSE.seconds, slots: 1, at: "path" }, needsTowns: true, tryAt: 4200 },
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
    /** What the server has going on. It doesn't say yet. */
    server?: "bloodMoon" | "solarEclipse" | null;
    /** Instead of what the calendar says, for trying it out. */
    special?: EffectId;
}

/** A part of all days or nights, always the same ones. Each `use` picks others. */
const isLucky = (day: number, share: number, use: number) => hash(day % 9973, use) < share;

/** The effects of this moment. Everybody gets the same ones. */
export function effectsAt(moment: Moment): EffectId[] {
    const { now, ticks, server, special = specialOn(now) } = moment;
    // Nothing else belongs into these two
    if (server) return isTimeFor(server, ticks) ? [server] : [];
    const season = seasonOn(now);
    const all = [...(season ? seasonEffects(season, now) : []), ...aprilFools(moment), ...moods(moment), ...nature(moment), ...(special ? [special] : [])];
    return [...new Set(all)].filter((id) => isTimeFor(id, ticks));
}

/** Belongs to the world, so it comes often and stays small. */
function nature({ now, ticks, weather, dryAt }: Moment): EffectId[] {
    if (weather !== "clear") return [];
    const day = dayOf(ticks);
    const all: EffectId[] = [];
    if (isLucky(day, 0.2, 24)) all.push("petals");
    // Fog begins before the day does
    if (isLucky(dayOf(ticks + 2000), 0.3, 21)) all.push("morningFog");
    if (isLucky(day, 0.5, 22)) all.push("birds");
    if (isLucky(day, 0.6, 23)) all.push("fireflies");
    if (dryAt && now.getTime() - dryAt.getTime() < RAINBOW_SECONDS * 1000) all.push("rainbow");
    return all;
}

/** On 1 April, for a few minutes of every hour. That has three days of the game. */
function aprilFools({ now, ticks }: Moment): EffectId[] {
    return now.getUTCMonth() === 3 && now.getUTCDate() === 1 && dayOf(ticks) % 3 === 0 ? ["chickenRain"] : [];
}

/** Small ones, a few times on every real day. That has 72 days of the game. */
function moods({ ticks, weather }: Moment): EffectId[] {
    const day = dayOf(ticks);
    if (weather !== "clear") return [];
    const all: EffectId[] = [];
    if (isLucky(day, 0.14, 11) && cloudsOf(day) === "clear") all.push("aurora");
    if (isLucky(day, 0.06, 12)) all.push("shootingStars");
    return all;
}

function seasonEffects(season: SeasonId, now: Date): readonly EffectId[] {
    const { daily, onTheDay, isTheDay } = SEASONS[season];
    return isTheDay(now) ? [...daily, ...onTheDay] : daily;
}
