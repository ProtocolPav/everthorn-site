import * as React from "react";

const getServerSnapshot = () => false;

/** Whether a media query matches now. False on the server. */
export function useMediaQuery(query: string): boolean {
    const subscribe = React.useCallback(
        (onStoreChange: () => void) => {
            const list = window.matchMedia(query);
            list.addEventListener("change", onStoreChange);
            return () => list.removeEventListener("change", onStoreChange);
        },
        [query],
    );
    const getSnapshot = React.useCallback(() => window.matchMedia(query).matches, [query]);

    return React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
