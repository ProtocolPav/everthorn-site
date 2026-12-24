import { nextDay } from "@/components/features/map/lib/days.ts";
import { DAY } from "@/components/features/map/lib/daylight.ts";
import { effectOf, effectsAt, type EffectId, type Moment } from "@/components/features/map/lib/effects.ts";
import type { Weather } from "@/components/features/map/lib/weather.ts";

/**
 * Whole events to watch as visitors will see them, only for testing. Each begins shortly before something happens, on a
 * date it belongs to, and then the clock runs.
 */
export interface PreviewEvent {
    name: string;
    group: "Seasons" | "Special evenings" | "Sky and nature" | "From the server";
    /** Without one, it's a date on which nothing else happens. */
    date?: string;
    /** What has to come that day. It begins at the first of them. */
    wants: readonly EffectId[];
    /** The time of day it begins at instead. */
    from?: number;
    special?: EffectId;
    server?: Moment["server"];
    /** It rains at first, and stops after this many seconds. */
    dryAfter?: number;
}

const PLAIN_DATE = "2027-08-05";
/** This many ticks before the first effect. */
const HEAD_START = 200;

const evening = (id: EffectId, name = effectOf(id).name): PreviewEvent => ({ name, group: "Special evenings", wants: [id], special: id });

export const PREVIEW_EVENTS = {
    halloween: { name: "Halloween", group: "Seasons", date: "2027-10-31", wants: ["bats", "purpleFog"] },
    christmas: { name: "Christmas", group: "Seasons", date: "2027-12-18", wants: [], from: 12200 },
    christmasEve: { name: "Christmas Eve", group: "Seasons", date: "2027-12-24", wants: ["sleigh"] },
    aprilFools: { name: "April Fools", group: "Seasons", date: "2027-04-01", wants: ["chickenRain"] },
    easter: { name: "Easter", group: "Seasons", date: "2027-03-28", wants: ["petals", "eggs"], from: 500 },
    everthornWeek: { name: "Everthorn week", group: "Seasons", date: "2027-06-10", wants: [], from: 12200 },
    everthornDay: { name: "Everthorn Day", group: "Seasons", date: "2027-06-14", wants: ["fireworks"] },
    partyParrot: evening("partyParrot"),
    disco: evening("disco"),
    giantCat: evening("giantCat"),
    cloudShapes: evening("cloudShapes"),
    meteors: evening("meteors"),
    enderNight: evening("enderNight"),
    sculkNight: evening("sculkNight"),
    fireworks: evening("fireworks"),
    aurora: { name: "Aurora", group: "Sky and nature", wants: ["aurora"] },
    shootingStars: { name: "Shooting stars", group: "Sky and nature", wants: ["shootingStars"] },
    foggyMorning: { name: "Foggy morning", group: "Sky and nature", wants: ["morningFog"], from: 0 },
    natureDay: { name: "Day in nature", group: "Sky and nature", wants: ["petals", "birds", "fireflies"], from: 700 },
    afterRain: { name: "After the rain", group: "Sky and nature", wants: [], from: 5000, dryAfter: 8 },
    bloodMoon: { name: "Blood moon", group: "From the server", wants: ["bloodMoon"], server: "bloodMoon" },
    solarEclipse: { name: "Solar eclipse", group: "From the server", wants: ["solarEclipse"], server: "solarEclipse" },
} as const satisfies Record<string, PreviewEvent>;

export type PreviewId = keyof typeof PREVIEW_EVENTS;
export const PREVIEW_IDS = Object.keys(PREVIEW_EVENTS) as PreviewId[];
export const previewOf = (id: PreviewId): PreviewEvent => PREVIEW_EVENTS[id];

/** The date, weather and full time an event begins with. The day is one after this. */
export function beginningOf(id: PreviewId, day: number): { now: Date; ticks: number; weather: Weather } {
    const { date, wants, from, special, server, dryAfter } = previewOf(id);
    const now = new Date(`${date ?? PLAIN_DATE}T12:00:00Z`);
    const comes = (effect: EffectId, on: number) =>
        effectsAt({ now, ticks: on * DAY + effectOf(effect).tryAt, weather: "clear", special, server }).includes(effect);
    const fitting = nextDay(day, (on) => wants.every((effect) => comes(effect, on)));
    const first = Math.min(...wants.map((effect) => effectOf(effect).during?.[0] ?? 0));
    return { now, ticks: fitting * DAY + (from ?? Math.max(0, first - HEAD_START)), weather: dryAfter ? "rain" : "clear" };
}
