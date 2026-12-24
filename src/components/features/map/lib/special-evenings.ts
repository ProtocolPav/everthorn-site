import type { EffectId } from "@/components/features/map/lib/effects.ts";
import { hash } from "@/components/features/map/lib/noise.ts";

/** What can happen on a special evening. Each has its turn before any of them comes again. */
export const SPECIALS: readonly EffectId[] = [
    "partyParrot",
    "slimeRain",
    "chickenRain",
    "upsideDownRain",
    "disco",
    "giantCat",
    "cloudShapes",
    "meteors",
    "enderNight",
    "sculkNight",
    "fireworks",
];

const PER_WEEK = 2;
/** They begin between these hours (UTC), when most players are around. */
const BEGINS = { earliest: 18, latest: 20 };
/** Three days and nights of the game, so there's time to see it. */
const LASTS_HOURS = 1;

const HOUR_MS = 3_600_000;
const WEEK_MS = 7 * 24 * HOUR_MS;
/** The first Monday of the calendar computers use. */
const FIRST_MONDAY = 4 * 24 * HOUR_MS;

/** The same list in an order that belongs to this number. */
function shuffled<T>(list: readonly T[], use: number) {
    return list
        .map((item, i) => ({ item, at: hash(i, use) }))
        .sort((a, b) => a.at - b.at)
        .map(({ item }) => item);
}

/** What happens right now, if this is a special evening. The same for everybody. */
export function specialOn(date: Date): EffectId | null {
    const time = date.getTime() - FIRST_MONDAY;
    const week = Math.floor(time / WEEK_MS);
    const hours = (time - week * WEEK_MS) / HOUR_MS;
    const evenings = shuffled([0, 1, 2, 3, 4, 5, 6], week + 5000).slice(0, PER_WEEK).sort((a, b) => a - b);
    const turn = evenings.findIndex((day, i) => {
        const begins = day * 24 + BEGINS.earliest + (BEGINS.latest - BEGINS.earliest) * hash(week, i + 40);
        return hours >= begins && hours < begins + LASTS_HOURS;
    });
    if (turn < 0) return null;
    const count = week * PER_WEEK + turn;
    return shuffled(SPECIALS, Math.floor(count / SPECIALS.length))[count % SPECIALS.length];
}
