import { ease } from "@/components/features/map/lib/noise.ts";

/** Most gusts at once. The shader has room for as many. */
export const MOST_GUSTS = 10;

/** In px. A finger covers what's under it, so it needs a wider view. */
const REACH = { mouse: 95, touch: 150 };
/** Seconds until the clouds are fully open, and until they have closed again. */
const OPEN_SECONDS = 0.3;
const CLOSE_SECONDS = 1.5;
/** How long a touched place stays open after the finger is gone: time to look at it. */
const LINGER_SECONDS = 2.5;
/** The wind comes after the pointer, instead of being stuck to it. In seconds. */
const LAG_SECONDS = 0.09;
/** A new gust every so many of its reach. */
const APART = 0.45;

/** A place where the clouds are blown away. All in blocks. */
export interface Gust {
    x: number;
    z: number;
    reach: number;
    /** 0 to 1. */
    strength: number;
}

interface FadingGust extends Gust {
    /** Seconds until it starts to close. */
    linger: number;
    /** 1 just after that, 0 when closed. */
    left: number;
}

/**
 * The wind of a mouse or a finger. It follows the pointer over the ground, and leaves a wake that slowly closes. A
 * place that was touched stays open for a while, because that's the only way to look at it.
 */
export class Gusts {
    private pointer: { x: number; y: number; isTouch: boolean } | null = null;
    private current: Gust | null = null;
    private wake: FadingGust[] = [];

    /** Where the mouse or finger is, in px. */
    follow(x: number, y: number, isTouch: boolean) {
        this.pointer = { x, y, isTouch };
    }

    /** The mouse left the map, or the finger let go. */
    release() {
        if (this.pointer) this.leave(this.pointer.isTouch ? LINGER_SECONDS : 0);
        this.pointer = null;
    }

    /** `groundAt` gives the `[x, z]` of a place on the screen. */
    advance(seconds: number, resolution: number, groundAt: (x: number, y: number) => number[]) {
        for (const gust of this.wake) {
            if (gust.linger > 0) gust.linger -= seconds;
            else gust.left -= seconds / CLOSE_SECONDS;
        }
        this.wake = this.wake.filter(({ left }) => left > 0);
        if (!this.pointer) return;

        const [x, z] = groundAt(this.pointer.x, this.pointer.y);
        const reach = (this.pointer.isTouch ? REACH.touch : REACH.mouse) * resolution;
        this.current ??= { x, z, reach, strength: 0 };
        const { current } = this;
        const closer = 1 - Math.exp(-seconds / LAG_SECONDS);
        current.x += (x - current.x) * closer;
        current.z += (z - current.z) * closer;
        current.reach = reach;
        current.strength = Math.min(1, current.strength + seconds / OPEN_SECONDS);
        const last = this.wake.at(-1);
        if (!last || Math.hypot(last.x - current.x, last.z - current.z) > APART * reach) this.wake.push({ ...current, linger: 0, left: 1 });
        if (this.wake.length >= MOST_GUSTS) this.wake.shift();
    }

    list(): Gust[] {
        const wake = this.wake.map(({ x, z, reach, strength, left }) => ({ x, z, reach, strength: strength * ease(left) }));
        return this.current ? [...wake, this.current] : wake;
    }

    /** Turns the current gust into the end of its wake. The next one starts wherever the pointer comes down. */
    private leave(linger: number) {
        if (this.current) this.wake = [...this.wake, { ...this.current, linger, left: 1 }].slice(1 - MOST_GUSTS);
        this.current = null;
    }
}
