import * as React from "react";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onStoreChange: () => void) {
    const mql = window.matchMedia(REDUCED_MOTION_QUERY);
    mql.addEventListener("change", onStoreChange);
    return () => mql.removeEventListener("change", onStoreChange);
}

const getSnapshot = () => window.matchMedia(REDUCED_MOTION_QUERY).matches;
const getServerSnapshot = () => false;

/**
 * True when the visitor asked for less motion. Unlike `useReducedMotion` from
 * `motion/react`, the first render matches the server's, so the starting styles
 * of an animation are cleared again instead of staying on the page.
 */
export function useReducedMotion() {
    return React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
