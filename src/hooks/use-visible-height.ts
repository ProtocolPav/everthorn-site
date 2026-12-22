import * as React from "react";

function subscribe(onChange: () => void) {
    window.visualViewport?.addEventListener("resize", onChange);
    return () => window.visualViewport?.removeEventListener("resize", onChange);
}

/** The height of the page that can be seen, in pixels: without the keyboard on phones, which CSS doesn't know about. */
export function useVisibleHeight(): number {
    return React.useSyncExternalStore(
        subscribe,
        () => Math.round(window.visualViewport?.height ?? window.innerHeight),
        () => 0,
    );
}
