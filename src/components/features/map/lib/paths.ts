/**
 * Where the few that cross the whole world are, so everybody sees them in the same place. The shader draws them, and
 * reads some of these numbers too.
 */

/** Where something is after some seconds. The seed is the same for everybody. `radius` is the world's. */
type Path = (age: number, seed: number, radius: number) => { x: number; z: number };

/** The seed also decides which way they go. The shader does the same. */
const eastwards = (seed: number) => (seed < 0.5 ? 1 : -1);

/** The sleigh: once over the world, in long waves. */
export const SLEIGH = { seconds: 240, wave: 260, bend: 800 };
/** The cat: from one side to the other. It sits down at each of `sits`, for `rest` seconds. */
export const CAT = { seconds: 300, sits: [55, 135, 215], rest: 22, reach: 2400 };
/** The shadow of the moon. */
export const ECLIPSE = { seconds: 180, reach: 1250 };

/** How many seconds of its time the cat has walked. */
function walkedFor(age: number) {
    return CAT.sits.reduce((left, from) => left - Math.min(CAT.rest, Math.max(0, age - from)), age);
}

export const PATHS = {
    sleigh(age, seed, radius) {
        const reach = radius * 1.05;
        const x = eastwards(seed) * (-reach + (2 * reach * age) / SLEIGH.seconds);
        return { x, z: (seed - 0.5) * radius * 0.7 + SLEIGH.wave * Math.sin(x / SLEIGH.bend) };
    },
    giantCat(age, seed, radius) {
        const reach = Math.min(CAT.reach, radius);
        const x = eastwards(seed) * (-reach + (2 * reach * walkedFor(age)) / walkedFor(CAT.seconds));
        return { x, z: (seed - 0.5) * radius * 0.4 + 220 * Math.sin(x / 700) };
    },
    solarEclipse(age, _seed, radius) {
        const reach = radius + ECLIPSE.reach * 1.3;
        const x = -reach + (2 * reach * age) / ECLIPSE.seconds;
        return { x, z: x * 0.08 };
    },
} satisfies Record<string, Path>;
