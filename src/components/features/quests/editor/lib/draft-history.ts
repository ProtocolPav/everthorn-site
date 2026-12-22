/** Something that's being edited, with what it was before. */
export interface DraftHistory<T> {
    past: T[];
    now: T;
    future: T[];
    /** What made the last change. */
    by: string | null;
}

export function startHistory<T>(now: T): DraftHistory<T> {
    return { past: [], now, future: [], by: null };
}

/** Makes a change. Changes in a row with the same `by`, like typing in one field, are undone together. */
export function change<T>({ past, now, by: last }: DraftHistory<T>, next: T, by: string | null = null): DraftHistory<T> {
    const goesOn = by !== null && by === last;
    return { past: goesOn ? past : [...past, now], now: next, future: [], by };
}

/** Finishes the last change, so that both are undone together. */
export function amend<T>({ past }: DraftHistory<T>, next: T): DraftHistory<T> {
    return { past, now: next, future: [], by: null };
}

export function undo<T>(history: DraftHistory<T>): DraftHistory<T> {
    const { past, now, future } = history;
    if (past.length === 0) return history;
    return { past: past.slice(0, -1), now: past[past.length - 1], future: [now, ...future], by: null };
}

export function redo<T>(history: DraftHistory<T>): DraftHistory<T> {
    const { past, now, future } = history;
    if (future.length === 0) return history;
    return { past: [...past, now], now: future[0], future: future.slice(1), by: null };
}
