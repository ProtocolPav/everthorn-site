import type { EffectId } from "@/components/features/map/lib/effects.ts";
import type { Tones } from "@/components/features/map/lib/light-map.ts";

export type SeasonId = "halloween" | "christmas" | "easter" | "everthorn";

interface Season {
    name: string;
    lights?: Tones;
    /** Small touches, on every day of the season. */
    daily: readonly EffectId[];
    /** Only on the day itself. */
    onTheDay: readonly EffectId[];
    isTheDay: (date: Date) => boolean;
    isOn: (date: Date) => boolean;
}

const DAY_MS = 86_400_000;
/** The month and day as one number: 1224 is Christmas Eve. The same everywhere in the world. */
const dateNumber = (date: Date) => (date.getUTCMonth() + 1) * 100 + date.getUTCDate();

/** Easter Sunday, in UTC. This is the usual way to work it out (Meeus, Jones and Butcher). */
export function easterOf(year: number) {
    const a = year % 19;
    const [b, c] = [Math.floor(year / 100), year % 100];
    const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
    const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const at = h + l - 7 * m + 114;
    return new Date(Date.UTC(year, Math.floor(at / 31) - 1, (at % 31) + 1));
}

/** Days from Easter Sunday. */
const fromEaster = (date: Date) => Math.floor((date.getTime() - easterOf(date.getUTCFullYear()).getTime()) / DAY_MS);

/** They change what's already there a little, so people notice after a moment. The show is only on the day itself. */
export const SEASONS: Record<SeasonId, Season> = {
    halloween: {
        name: "Halloween",
        lights: { colours: [[255, 128, 32], [255, 150, 48], [186, 92, 255]], patch: 1 },
        daily: ["bats", "purpleFog"],
        onTheDay: [],
        isTheDay: (date) => dateNumber(date) === 1031,
        isOn: (date) => dateNumber(date) >= 1018 && dateNumber(date) <= 1101,
    },
    christmas: {
        name: "Christmas",
        lights: { colours: [[255, 44, 36], [255, 44, 36], [64, 226, 84], [255, 200, 96]], patch: 3 },
        daily: [],
        onTheDay: ["sleigh"],
        isTheDay: (date) => dateNumber(date) === 1224,
        isOn: (date) => dateNumber(date) >= 1211 || dateNumber(date) === 101,
    },
    easter: {
        name: "Easter",
        daily: ["pastelClouds", "eggs", "petals"],
        onTheDay: [],
        isTheDay: (date) => fromEaster(date) === 0,
        isOn: (date) => fromEaster(date) >= -4 && fromEaster(date) <= 3,
    },
    everthorn: {
        name: "Everthorn Day",
        lights: { colours: [[255, 116, 178], [255, 214, 92], [98, 238, 164], [104, 170, 255], [192, 130, 255]], patch: 8 },
        daily: [],
        onTheDay: ["fireworks"],
        isTheDay: (date) => dateNumber(date) === 614,
        isOn: (date) => dateNumber(date) >= 607 && dateNumber(date) <= 621,
    },
};

export const SEASON_IDS = Object.keys(SEASONS) as SeasonId[];

export const seasonOn = (date: Date) => SEASON_IDS.find((id) => SEASONS[id].isOn(date)) ?? null;
