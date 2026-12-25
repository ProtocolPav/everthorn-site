import { useCallback, useSyncExternalStore } from "react";

import { HEADINGS_ON_PAGE } from "@/components/features/wiki/lib/contents.ts";

function subscribe(onStoreChange: () => void) {
    window.addEventListener("scroll", onStoreChange, { passive: true });
    window.addEventListener("resize", onStoreChange);
    return () => {
        window.removeEventListener("scroll", onStoreChange);
        window.removeEventListener("resize", onStoreChange);
    };
}

/**
 * The last heading that reached the place where jumping to it would put it, so
 * the one someone is reading under. That place is the headings' scroll margin
 * (`WikiPlate`). -1 above the first heading.
 */
function readOpenHeading(): number {
    const headings = [...document.querySelectorAll(HEADINGS_ON_PAGE)];
    if (headings.length === 0) return -1;
    const line = parseFloat(getComputedStyle(headings[0]).scrollMarginTop) + 8;
    return headings.filter((heading) => heading.getBoundingClientRect().top <= line).length - 1;
}

function goToHeading(index: number): void {
    const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.querySelectorAll(HEADINGS_ON_PAGE)[index]?.scrollIntoView({ block: "start", behavior: isCalm ? "instant" : "smooth" });
}

/** Which heading of the page is being read, and a way to go to another one. */
export function useOpenHeading() {
    const open = useSyncExternalStore(subscribe, readOpenHeading, () => -1);
    return { open, goTo: useCallback(goToHeading, []) };
}
