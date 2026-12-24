import React from "react";
import { type HapticDrag, hapticDrag } from "ios-haptics";

/**
 * Haptic ticks while a finger drags over an element, in Safari on iOS. Does nothing anywhere else.
 *
 * iOS only plays them for a native switch under the finger, so this puts an invisible one over the
 * element. Give it an empty element made just for the drag: the switch takes its touches (they still
 * bubble up), and it can't tell left from right when the finger leaves the element sideways.
 *
 * Returns `tick`, which plays one.
 */
export function useHapticDrag(element: React.RefObject<HTMLElement | null>) {
    const drag = React.useRef<HapticDrag | null>(null);

    React.useEffect(() => {
        const handle = hapticDrag(element.current);
        drag.current = handle;
        return () => handle.destroy();
    }, [element]);

    return React.useCallback(() => drag.current?.trigger(), []);
}
