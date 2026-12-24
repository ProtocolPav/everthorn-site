import { DAY, timeOf } from "@/components/features/map/lib/daylight.ts";
import { ease, hash } from "@/components/features/map/lib/noise.ts";

/**
 * The game counts its time in one number, from the start of the world: 24000 ticks for each day. So everybody can
 * work out the same sky for the same day.
 */

/** Days start at sunrise, like in the game. */
export const dayOf = (ticks: number) => Math.floor(ticks / DAY);

export type CloudDay = "clear" | "few" | "cloudy";

/** How much of the sky has clouds. */
const COVER: Record<CloudDay, number> = { clear: 0.08, few: 0.27, cloudy: 0.44 };

/** Always the same for the same day, without any pattern. */
export function cloudsOf(day: number): CloudDay {
    const chance = hash(day % 9973, 77);
    if (chance < 0.3) return "clear";
    return chance < 0.7 ? "few" : "cloudy";
}

/** How much of the sky has clouds right now. By night, one day's clouds turn into those of the next. */
export function coverAt(ticks: number) {
    const day = dayOf(ticks);
    const [today, tomorrow] = [COVER[cloudsOf(day)], COVER[cloudsOf(day + 1)]];
    const share = Math.max(0, timeOf(ticks) / (DAY / 2) - 1);
    return today + (tomorrow - today) * ease(share);
}

const PHASES = 8;
/** The moon in the night after this day, as in the game: 0 is full, 4 is new. */
export const moonPhase = (day: number) => ((day % PHASES) + PHASES) % PHASES;

/** How much of the moon can be seen, 0 to 1. */
export const moonLight = (day: number) => Math.abs(moonPhase(day) - PHASES / 2) / (PHASES / 2);

/** The first day after this one that fits. */
export function nextDay(day: number, fits: (day: number) => boolean) {
    let next = day + 1;
    while (!fits(next)) next++;
    return next;
}
