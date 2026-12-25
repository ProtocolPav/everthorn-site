/** What Thorny is up to. Visitors only ever see them happy; for members they are hungry until they are fed. */
type Act = "hungry" | "catching" | "chewing" | "happy";

interface Bit {
    x: number;
    y: number;
    /** From 1, new, to 0, gone. */
    life: number;
}

interface Crumb extends Bit {
    speedX: number;
    speedY: number;
    isCup: boolean;
}

interface Heart extends Bit {
    phase: number;
}

export interface ThornyState {
    act: Act;
    actSince: number;
    /** Stays fed for a moment after the pointer has left. */
    fedUntil: number;
    /** When they feed themselves next, on a touch screen. */
    nextTreat: number | null;
    /** How far through a hop, from 0 to 1, or null when on the ground. */
    hop: number | null;
    jaw: number;
    ears: number;
    joy: number;
    tail: number;
    bites: number;
    nextHeart: number;
    crumbs: Crumb[];
    hearts: Heart[];
}

interface ThornyInput {
    now: number;
    elapsed: number;
    /** For members. */
    canBeHungry: boolean;
    /** Someone points at them or at the button. */
    isReaching: boolean;
    /** Without a pointer to hover with, they get a treat by themselves now and then. */
    isTouch: boolean;
}

/** One frame of Thorny. Every position is a whole pixel. */
export interface ThornyPose {
    /** How far the body is above where it stands, and how far the feet are off the ground. */
    up: number;
    feetUp: number;
    jaw: number;
    /** How far the ears hang down. */
    ears: number;
    /** How far up each part of the tail swings, from the body to the rose. */
    tail: number[];
    isRoseOpen: boolean;
    /** How far along its way into the mouth the cup is, from 0 to 1. */
    cup: number | null;
    crumbs: { x: number; y: number; isCup: boolean; opacity: number }[];
    hearts: { x: number; y: number; opacity: number }[];
}

const CATCH_MS = 620;
const BITE_MS = 360;
const BITES = 3;
const HOP_MS = 760;
const TREAT_MS = 4600;
const TREAT_EVERY_MS = 11_000;
const TAIL_PARTS = 5;

export function createThorny(): ThornyState {
    return {
        act: "hungry",
        actSince: 0,
        fedUntil: 0,
        nextTreat: null,
        hop: null,
        jaw: 0,
        ears: 0,
        joy: 0,
        tail: 0,
        bites: 0,
        nextHeart: 0,
        crumbs: [],
        hearts: [],
    };
}

/** Moves a value towards a goal, quickly at first. */
function ease(from: number, to: number, elapsed: number, ms: number): number {
    return from + (to - from) * (1 - Math.exp(-elapsed / ms));
}

function clamp(value: number): number {
    return Math.max(0, Math.min(1, value));
}

/** How high the body is during a hop: it crouches, flies, and dips as it lands. */
function getHopHeight(hop: number | null): number {
    if (hop === null || hop < 0) return 0;
    if (hop < 0.16) return -1.2 * (hop / 0.16);
    if (hop < 0.74) {
        const flight = (hop - 0.16) / 0.58;
        return 21 * flight * (1 - flight) - 1.2 * (1 - flight) ** 5;
    }
    const landing = (hop - 0.74) / 0.26;
    return -1.3 * Math.sin(Math.PI * landing) * (1 - landing * 0.4);
}

function getNextAct(state: ThornyState, isFed: boolean, now: number): Act {
    const actTime = now - state.actSince;
    switch (state.act) {
        case "hungry":
            return isFed ? "catching" : "hungry";
        case "catching":
            return actTime > CATCH_MS ? "chewing" : "catching";
        case "chewing":
            return actTime > BITE_MS * BITES ? "happy" : "chewing";
        case "happy":
            return !isFed && actTime > 1500 ? "hungry" : "happy";
    }
}

function getJawGoal(act: Act, actTime: number, now: number): number {
    switch (act) {
        case "happy":
            return 0;
        case "catching":
            return Math.min(3.4, actTime / 60);
        case "chewing":
            return 1.35 + 1.35 * Math.cos((actTime / BITE_MS) * 2 * Math.PI);
        case "hungry": {
            // The mouth hangs open a little, and every few seconds it opens wide in a hopeful "aah"
            const isWide = Math.sin(now / 1040) > 0;
            return 0.9 + Math.max(0, Math.sin(now / 520)) ** 3 * (isWide ? 2.1 : 0.5);
        }
    }
}

/** Moves Thorny on by one frame. */
export function moveThorny(state: ThornyState, { now, elapsed, canBeHungry, isReaching, isTouch }: ThornyInput) {
    if (isReaching) state.fedUntil = now + (canBeHungry ? 3000 : 200);
    if (isTouch) {
        state.nextTreat ??= now + 1500;
        if (now > state.nextTreat) {
            state.fedUntil = now + TREAT_MS;
            state.nextTreat = now + TREAT_EVERY_MS;
        }
    }
    const isFed = now < state.fedUntil;

    const act = canBeHungry ? getNextAct(state, isFed, now) : "happy";
    if (act !== state.act) {
        // A meal ends with a hop; visitors meet them already happy
        if (state.act === "chewing" && act === "happy") state.hop = 0;
        state.act = act;
        state.actSince = now;
        state.bites = 0;
    }
    const actTime = now - state.actSince;
    const isHappy = act === "happy";

    state.jaw = ease(state.jaw, getJawGoal(act, actTime, now), elapsed, act === "chewing" ? 22 : 70);
    state.ears = ease(state.ears, act === "hungry" ? 1.3 : 0, elapsed, 110);
    state.joy = ease(state.joy, isHappy ? 1 : 0, elapsed, 140);
    state.tail += elapsed / (!isHappy ? 420 : isFed ? 75 : 170);

    if (act === "chewing" && state.bites < BITES && actTime > BITE_MS * (state.bites + 0.5)) {
        state.bites++;
        for (let i = 0; i < 5; i++) {
            state.crumbs.push({
                x: 10 + Math.random() * 9,
                y: 21,
                speedX: (Math.random() - 0.5) * 0.018,
                speedY: -0.008 - Math.random() * 0.008,
                isCup: i % 2 === 1,
                life: 1,
            });
        }
    }

    const isCheering = isFed && isHappy;
    if (state.hop !== null) {
        state.hop += elapsed / HOP_MS;
        if (state.hop >= 1) state.hop = isCheering ? 0 : null;
    } else if (isCheering) {
        state.hop = 0;
    }
    if (isCheering && now > state.nextHeart) {
        state.nextHeart = now + 430;
        state.hearts.push({ x: 5 + Math.random() * 17, y: 8, life: 1, phase: Math.random() * 6 });
    }

    for (const heart of state.hearts) {
        heart.y -= elapsed * 0.0058;
        heart.life -= elapsed / 1300;
    }
    for (const crumb of state.crumbs) {
        crumb.speedY += elapsed * 0.00006;
        crumb.x += crumb.speedX * elapsed;
        crumb.y += crumb.speedY * elapsed;
        crumb.life -= elapsed / 800;
    }
    state.hearts = state.hearts.filter((heart) => heart.life > 0);
    state.crumbs = state.crumbs.filter((crumb) => crumb.life > 0);
}

/** Thorny as drawn. The movement is worked out exactly and then put on the pixel grid, so it stays pixel art. */
export function getThornyPose(state: ThornyState, now: number): ThornyPose {
    const height = getHopHeight(state.hop);
    const isJoyful = state.joy > 0.5;
    const breath = state.hop === null ? 0.45 + Math.sin(now / (isJoyful ? 330 : 480)) * 0.45 : 0;
    const up = Math.round(height + breath);
    // The ears are a little behind the body
    const flick = state.hop === null ? 0 : Math.max(-1, Math.min(1, getHopHeight(state.hop - 0.07) - height));

    return {
        up,
        feetUp: Math.max(0, up - 1),
        jaw: Math.round(state.jaw),
        ears: Math.round(state.ears + flick),
        tail: Array.from({ length: TAIL_PARTS }, (_, part) =>
            Math.round(Math.sin(state.tail - part * 0.55) * (0.3 + state.joy * 0.7) * Math.min(1, part / 3)),
        ),
        isRoseOpen: isJoyful,
        cup: state.act === "catching" ? clamp((now - state.actSince) / CATCH_MS) : null,
        crumbs: state.crumbs.map(({ x, y, isCup, life }) => ({ x: Math.round(x), y: Math.round(y), isCup, opacity: clamp(life * 3) })),
        hearts: state.hearts.map(({ x, y, phase, life }) => ({
            x: Math.round(x + Math.sin(now / 260 + phase) * 0.7),
            y: Math.round(y),
            opacity: Math.min(clamp(life * 2.2), clamp((1 - life) * 9)),
        })),
    };
}

/** For people who prefer reduced motion: Thorny well fed, standing still. */
export const STILL_POSE: ThornyPose = {
    up: 0,
    feetUp: 0,
    jaw: 0,
    ears: 0,
    tail: Array.from({ length: TAIL_PARTS }, () => 0),
    isRoseOpen: true,
    cup: null,
    crumbs: [],
    hearts: [],
};
