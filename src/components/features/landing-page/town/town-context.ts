import { createContext, use } from "react";

interface TownControls {
    /** The block in hand, by hotbar slot. */
    slot: number;
    pickSlot: (slot: number) => void;
    /** What the hotbar says at the moment. */
    line: string;
    placedCount: number;
    /** Places the block in hand without a pointer. */
    placeAnywhere: (slot: number) => void;
    /** The town is drawn and can be built on. */
    ready: boolean;
}

export const TownContext = createContext<TownControls | null>(null);

export function useTown(): TownControls {
    const controls = use(TownContext);
    if (!controls) throw new Error("useTown must be used inside <Town>");
    return controls;
}
