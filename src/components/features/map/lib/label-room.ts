export interface Box {
    left: number;
    top: number;
    right: number;
    bottom: number;
}

export interface LabelBox extends Box {
    /** The marker the name belongs to. */
    id: string;
    /** Lower goes first when two names want the same room. */
    priority: number;
    /** Whether it had room last time. */
    shown: boolean;
    /** Always shows, whatever it covers. Other names make room for it. */
    permanent: boolean;
}

/** Space a name needs around it to appear. Once shown it needs less, so names don't flicker while zooming. */
const ROOM_TO_APPEAR = 6;
const ROOM_TO_STAY = 1;

function overlaps(a: Box, b: Box, room: number): boolean {
    return a.left - room < b.right && a.right + room > b.left && a.top - room < b.bottom && a.bottom + room > b.top;
}

/** The ids of the names that fit without covering each other or another marker's icon, plus every permanent one. */
export function labelsWithRoom(labels: LabelBox[], icons: (Box & { id: string })[]): Set<string> {
    const placed = labels.filter((label) => label.permanent);
    const ordered = labels
        .filter((label) => !label.permanent)
        .sort((a, b) => a.priority - b.priority || Number(b.shown) - Number(a.shown));

    for (const label of ordered) {
        const room = label.shown ? ROOM_TO_STAY : ROOM_TO_APPEAR;
        if (placed.some((other) => overlaps(label, other, room))) continue;
        if (icons.some((icon) => icon.id !== label.id && overlaps(label, icon, 0))) continue;
        placed.push(label);
    }
    return new Set(placed.map((label) => label.id));
}

/** The ids of the names that step aside while `hovered` shows on top of them. Permanent names never do. */
export function labelsUnder(hovered: LabelBox, labels: LabelBox[]): Set<string> {
    return new Set(
        labels
            .filter((label) => label.id !== hovered.id && !label.permanent && overlaps(label, hovered, ROOM_TO_STAY))
            .map((label) => label.id),
    );
}
