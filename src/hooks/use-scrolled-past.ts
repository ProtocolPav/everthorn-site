import * as React from "react";

function subscribe(onStoreChange: () => void) {
    window.addEventListener("scroll", onStoreChange, { passive: true });
    return () => window.removeEventListener("scroll", onStoreChange);
}
const getServerSnapshot = () => false;

/** Whether the page is scrolled further down than this many pixels. Only re-renders when that changes. */
export function useScrolledPast(pixels: number): boolean {
    return React.useSyncExternalStore(subscribe, () => window.scrollY > pixels, getServerSnapshot);
}
