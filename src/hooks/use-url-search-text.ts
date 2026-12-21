import { useCallback, useEffect, useRef, useState } from "react";

import { useDebounce } from "@/hooks/use-debounce.ts";

/**
 * A search box whose text lives in the page address. The box runs ahead of the
 * URL while typing and `commit` writes it back after a pause; when the URL
 * changes some other way (Back, Clear all, a shared link), the box follows.
 *
 * `setText(next, true)` changes the box without committing, for when the
 * caller writes the URL itself in the same step.
 */
export function useUrlSearchText(value: string, commit: (text: string) => void, delay = 400) {
    const [text, setTextState] = useState(value);
    const typed = useDebounce(text, delay);
    const pushed = useRef(value.trim());
    const commitRef = useRef(commit);
    commitRef.current = commit;

    useEffect(() => {
        if (typed.trim() === pushed.current) return;
        pushed.current = typed.trim();
        commitRef.current(typed.trim());
    }, [typed]);

    useEffect(() => {
        if (value.trim() !== pushed.current) {
            pushed.current = value.trim();
            setTextState(value);
        }
    }, [value]);

    const setText = useCallback((next: string, committed = false) => {
        if (committed) pushed.current = next.trim();
        setTextState(next);
    }, []);

    return [text, setText] as const;
}
