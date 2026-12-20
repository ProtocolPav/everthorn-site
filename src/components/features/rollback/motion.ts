import type { Transition } from "motion/react";

/**
 * Rollback's motion vocabulary. Everything moves with one of these so the
 * story feels like one thing: quick, springy landings and blocky steps.
 */

/** Lands fast with no wobble: headlines, cards, toasts. */
const SNAP: Transition = { type: "spring", stiffness: 600, damping: 34, mass: 0.8 };

/** Lands with one bounce: icons, numbers finishing, badges. */
const POP: Transition = { type: "spring", stiffness: 520, damping: 16, mass: 0.7 };

/** Heavy drop, for things that fall into place (blocks, the banner). */
const THUD: Transition = { type: "spring", stiffness: 380, damping: 22, mass: 1.2 };

const FAST: Transition = { duration: 0.18, ease: [0.2, 0.9, 0.3, 1] };
const BASE: Transition = { duration: 0.35, ease: [0.2, 0.9, 0.3, 1] };

/** Delay between items in a list. */
const STAGGER = 0.06;

/** Quantises progress into steps, so motion looks pixel-snapped like the game. */
function blocky(steps: number): (t: number) => number {
    return (t) => Math.min(1, Math.floor(t * steps) / (steps - 1 || 1));
}

/** How long each slide stays before moving on by itself, in ms. */
const SLIDE_DURATION = 11_000;
/** Slides with something to do (the loom, the death screen) wait for the player. */
const SLIDE_DURATION_INTERACTIVE = Number.POSITIVE_INFINITY;

export { BASE, FAST, POP, SLIDE_DURATION, SLIDE_DURATION_INTERACTIVE, SNAP, STAGGER, THUD, blocky };
