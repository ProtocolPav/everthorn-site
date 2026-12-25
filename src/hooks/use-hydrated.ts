import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** False on the server and in the browser's first render of the server's HTML, true from then on. */
export function useHydrated(): boolean {
    return useSyncExternalStore(
        subscribe,
        () => true,
        () => false,
    );
}
