/** How sharp the sky is drawn, as a share of the screen's px. A slow machine goes down one by one. */
const STEPS = [1, 0.6, 0.35];
/** Slower than this many milliseconds a frame isn't smooth. That's below 40 frames per second. */
const SLOW_MS = 25;
/** A longer break isn't slowness: the tab was in the background, or something large was loading. */
const BREAK_MS = 600;
/** This many frames are looked at together, so a single hiccup doesn't matter. */
const FRAMES = 24;

/** Finds out how sharp a machine can draw the sky and stay smooth. It never goes back up, or it would keep changing. */
export class Sharpness {
    private step = 0;
    private slow = 0;
    private seen = 0;

    get share() {
        return STEPS[this.step];
    }

    /** Whether it had to go down at least once. */
    get isReduced() {
        return this.step > 0;
    }

    /** Call this for every frame of the screen, with the time since the one before. */
    add(milliseconds: number) {
        if (milliseconds > BREAK_MS) return;
        this.seen++;
        if (milliseconds > SLOW_MS) this.slow++;
        if (this.seen < FRAMES) return;
        if (this.slow > FRAMES * 0.6 && this.step < STEPS.length - 1) this.step++;
        [this.slow, this.seen] = [0, 0];
    }
}
