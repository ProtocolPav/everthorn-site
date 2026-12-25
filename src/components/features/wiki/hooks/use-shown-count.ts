import { useCallback, useState } from "react";

const STEP = 24;

/** How far each list was opened. Kept while the site is open, so Back finds the page as long as it was and can scroll to the same spot. */
const opened = new Map<string, number>();

/** Shows a long list in steps. `list` names what is listed: another list starts from the top. */
export function useShownCount(list: string) {
    const [, redraw] = useState(0);
    const count = opened.get(list) ?? STEP;

    const showMore = useCallback(() => {
        opened.set(list, (opened.get(list) ?? STEP) + STEP);
        redraw((n) => n + 1);
    }, [list]);

    return [count, showMore] as const;
}
