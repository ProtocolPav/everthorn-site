import { fromLegacyZoom } from "@/components/features/map/lib/projections.ts";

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

interface Room {
    /** Space in px that a name needs around it to appear. */
    appear: number;
    /** Once shown it needs less, so names don't flicker while zooming. */
    stay: number;
}

/** From afar only some names show, spread out, so the map stays easy to look at. */
const ROOM_FROM_AFAR: Room = { appear: 36, stay: 26 };
/** Up close people are looking for a place, so every name that fits shows. */
const ROOM_UP_CLOSE: Room = { appear: 6, stay: 1 };
const AFAR_UP_TO = fromLegacyZoom(-1);
const UP_CLOSE_FROM = fromLegacyZoom(1);

/** The space names need at an OL zoom. */
export function roomAt(zoom: number): Room {
    const closeness = Math.min(1, Math.max(0, (zoom - AFAR_UP_TO) / (UP_CLOSE_FROM - AFAR_UP_TO)));
    const between = (afar: number, close: number) => afar + (close - afar) * closeness;
    return {
        appear: between(ROOM_FROM_AFAR.appear, ROOM_UP_CLOSE.appear),
        stay: between(ROOM_FROM_AFAR.stay, ROOM_UP_CLOSE.stay),
    };
}

function overlaps(a: Box, b: Box, room: number): boolean {
    return a.left - room < b.right && a.right + room > b.left && a.top - room < b.bottom && a.bottom + room > b.top;
}

/**
 * The ids of the names that fit without crowding each other or covering another marker's icon, plus every
 * permanent one.
 */
export function labelsWithRoom(
    labels: LabelBox[],
    icons: (Box & { id: string })[],
    { appear, stay }: Room = ROOM_UP_CLOSE,
): Set<string> {
    const placed = labels.filter((label) => label.permanent);
    const ordered = labels
        .filter((label) => !label.permanent)
        .sort((a, b) => a.priority - b.priority || Number(b.shown) - Number(a.shown));

    for (const label of ordered) {
        const room = label.shown ? stay : appear;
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
            .filter((label) => label.id !== hovered.id && !label.permanent && overlaps(label, hovered, ROOM_UP_CLOSE.stay))
            .map((label) => label.id),
    );
}

// Optional: stacking is on trial and may go. To remove it, delete everything below, its tests, and in
// `core/label-room.tsx` the `stackPermanent` call and the `translate` it sets. Nearby players' names
// then overlap again.

/** Space between names in a stack. */
const STACK_GAP = 2;

/** Lays names out as one centred list, starting below the lowest marker they belong to. */
function column(names: LabelBox[]): LabelBox[] {
    const center = names.reduce((sum, { left, right }) => sum + (left + right) / 2, 0) / names.length;
    let top = Math.max(...names.map((name) => name.top));
    return names.map((name) => {
        const left = Math.round(center - (name.right - name.left) / 2);
        const box = { ...name, left, right: left + name.right - name.left, top, bottom: top + name.bottom - name.top };
        top = box.bottom + STACK_GAP;
        return box;
    });
}

/**
 * Permanent names can't hide, so those that would cover each other are moved into a list instead.
 * Returns every label, moved or not. The list is ordered by id, so it doesn't shuffle as players move.
 */
export function stackPermanent(labels: LabelBox[]): LabelBox[] {
    let stacks = labels
        .filter((label) => label.permanent)
        .sort((a, b) => a.id.localeCompare(b.id))
        .map((label) => ({ names: [label], boxes: [label] }));

    // A list takes more space than its names did, so it can reach another one: join those too
    for (let joined = true; joined; ) {
        joined = false;
        for (const stack of stacks) {
            const touching = stacks.filter(
                (other) =>
                    other === stack || other.boxes.some((a) => stack.boxes.some((b) => overlaps(a, b, 0))),
            );
            if (touching.length === 1) continue;
            const names = touching.flatMap((other) => other.names).sort((a, b) => a.id.localeCompare(b.id));
            stacks = [...stacks.filter((other) => !touching.includes(other)), { names, boxes: column(names) }];
            joined = true;
            break;
        }
    }

    const moved = new Map(stacks.flatMap((stack) => stack.boxes).map((box) => [box.id, box]));
    return labels.map((label) => moved.get(label.id) ?? label);
}
