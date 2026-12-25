/** Something to read or press, in garden pixels. `bottom` is how far it is above the ground. */
export interface ClearArea {
    left: number;
    right: number;
    bottom: number;
}

interface Flower {
    /** How far up the stem it grows. */
    at: number;
    /** Left (-1) or right (1) of the stem, or on top of it (0). */
    side: -1 | 0 | 1;
    isBig: boolean;
    /** Opens by itself. The others wait for a pointer. */
    opensAlone: boolean;
    /** Milliseconds until it opens by itself, once its vine is grown. */
    wait: number;
    isOpening: boolean;
    /** From 0, a bud, to 1, in full bloom. */
    bloom: number;
}

export interface Vine {
    x: number;
    height: number;
    /** The curve of the stem: how wide, how tight, where it starts, and how far the top leans over. */
    curve: { width: number; tightness: number; start: number; lean: number };
    isFront: boolean;
    /** Milliseconds after the garden starts before it comes up. */
    wait: number;
    /** How far the top is pushed aside, and how fast it is moving. */
    push: number;
    pushSpeed: number;
    flowers: Flower[];
}

interface GardenSize {
    width: number;
    height: number;
    /** On a phone. */
    isSmall: boolean;
    /** What the vines grow around. */
    clear: ClearArea[];
}

interface GardenPlan {
    vines: Vine[];
    grass: { height: number; phase: number }[];
    fireflies: { x: number; above: number; direction: number; phase: number }[];
    /** How far the lowest text is above the ground. */
    textBottom: number;
}

/**
 * How high the tallest vines grow, in garden pixels: with none beside the text, and with room there for a thicket.
 * Fixed on purpose. A narrow screen has a taller footer, and the flowers should stay low there.
 */
export const VINE_HEIGHT = { narrow: 62, wide: 120 };
/** The most a thicket grows to on each side, however wide the screen is. */
export const THICKET = { width: 40, vines: 4 };
/** Room for the fireflies' flight and the low flowers, in garden pixels. */
const FIREFLY_FLOOR = 8;

/** The same "random" numbers every time, so the garden looks the same on every page. */
function createRandom() {
    let seed = 7;
    const next = () => {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
    };
    return { next, between: (min: number, max: number) => min + next() * (max - min) };
}

/** Decides what grows where. Vines never reach into a clear area: they stop below it, or grow up beside it. */
export function planGarden({ width, height, isSmall, clear }: GardenSize, fireflyCeiling: number): GardenPlan {
    const { next, between } = createRandom();
    const vines: Vine[] = [];

    const margin = Math.min(...clear.map((area) => area.left), width / 2) - 5;
    const hasThicket = margin > 12;
    const tallest = Math.min(
        height * 0.97,
        VINE_HEIGHT.narrow + (VINE_HEIGHT.wide - VINE_HEIGHT.narrow) * Math.max(0, Math.min(1, (margin - 5) / 14)),
    );
    // With more room there is more open space between the flowers, not more flowers
    const thicketWidth = Math.min(margin, THICKET.width);
    const [minFlowerGap, maxFlowerGap] = hasThicket ? [17, 30] : [11, 19];
    const [minGroundGap, maxGroundGap] = hasThicket ? [10, 24] : [5, 12];
    const minTallGap = hasThicket ? 26 : 7;

    /** How high something at `x` can grow before it is this close to a clear area. */
    function getHeadroom(x: number, margin: number): number {
        const above = clear.filter((area) => x > area.left - margin && x < area.right + margin);
        return Math.min(height * 0.97, ...above.map((area) => area.bottom - 5));
    }

    function plant(x: number, vineHeight: number, isFront: boolean, wait: number, calm = 1, flowerSide: -1 | 0 | 1 = 0) {
        const vine: Vine = {
            x,
            height: Math.round(vineHeight),
            curve: { width: between(1.6, 3.4) * calm, tightness: between(0.1, 0.16), start: between(0, 6.3), lean: between(-5, 5) * calm },
            isFront,
            wait,
            push: 0,
            pushSpeed: 0,
            flowers: [],
        };
        for (let at = Math.trunc(between(10, 16)); at < vine.height - 6; at += Math.trunc(between(minFlowerGap, maxFlowerGap))) {
            const side = next() < 0.5 ? -1 : 1;
            vine.flowers.push({
                at,
                side: flowerSide || side,
                isBig: false,
                opensAlone: next() < (isSmall ? 0.7 : 0.5),
                wait: between(0, 1600),
                isOpening: false,
                bloom: 0,
            });
        }
        vine.flowers.push({ at: vine.height, side: 0, isBig: vine.height > 34, opensAlone: true, wait: between(0, 700), isOpening: false, bloom: 0 });
        vines.push(vine);
    }

    for (const side of [-1, 1] as const) {
        const fromEdge = (distance: number) => (side === 1 ? width - distance : distance);
        if (hasThicket) {
            // Tallest at the very edge, stepping down towards the text
            const count = Math.min(THICKET.vines, Math.round(thicketWidth / 3));
            for (let i = 0; i < count; i++) {
                const x = fromEdge(((i + 0.4) / count) * thicketWidth + between(-1, 1));
                const step = 1 - (i / count) ** 1.3 * 0.75;
                plant(x, tallest * step * between(0.88, 1), i % 2 === 1, i * 70 + between(0, 260), i > count * 0.6 ? 0.6 : 1);
            }
        } else {
            // No room beside the text: slim climbers against the edge, with their flowers turned away from it
            for (const [distance, share] of [[1.5, 1], [1, 0.68], [5, 0.42]]) {
                const x = fromEdge(distance);
                const headroom = distance > 4 ? getHeadroom(x, 6) : height;
                plant(x, Math.min(tallest * share * between(0.92, 1), headroom), distance < 2, between(0, 300), 0.2, side);
            }
        }
    }

    // Along the ground: low flowers everywhere, and taller ones where a gap in the text lets them through
    const start = hasThicket ? thicketWidth + 4 : 9;
    const textStart = hasThicket ? margin : 0;
    let lastTall = 0;
    for (let x = start; x < width - start; x += between(minGroundGap, maxGroundGap)) {
        const headroom = getHeadroom(x, 9);
        const toSide = Math.abs(x / width - 0.5) * 2;
        const isBesideText = x > textStart && x < width - textStart;
        if (isBesideText && headroom > (hasThicket ? 62 : 46) && x - lastTall > minTallGap) {
            lastTall = x;
            const limit = Math.min(headroom, hasThicket ? 64 + 22 * toSide : 52);
            plant(x, limit * between(0.55, 1), next() < 0.6, 350 + between(0, 700), 0.6);
        } else {
            const low = between(5, 13) + toSide * between(2, 14) + (next() < 0.3 ? between(6, 14) : 0);
            plant(x, Math.min(getHeadroom(x, 7), low), next() < 0.6, 300 + between(0, 900), 0.7);
        }
    }

    return {
        vines,
        grass: Array.from({ length: width }, () => ({ height: Math.trunc(between(0, 3.6)), phase: between(0, 6.3) })),
        fireflies: Array.from({ length: isSmall ? 7 : 13 }, () => ({
            x: between(4, width - 4),
            above: between(FIREFLY_FLOOR, fireflyCeiling - 2),
            direction: between(0, 6.3),
            phase: between(0, 6.3),
        })),
        textBottom: Math.min(height, ...clear.map((area) => area.bottom)),
    };
}
