import type { BlockTiles } from "@/components/features/landing-page/config/town-tiles.ts";

interface HotbarBlock extends BlockTiles {
    block: string;
    label: string;
}

export const HOTBAR: HotbarBlock[] = [
    { block: "planks_oak", label: "Oak planks", top: "planks_oak", side: "planks_oak" },
    { block: "brick", label: "Bricks", top: "brick", side: "brick" },
    { block: "grass", label: "Grass", top: "grass_top", side: "grass_side" },
    { block: "leaves_cherry", label: "Cherry leaves", top: "leaves_cherry", side: "leaves_cherry" },
    { block: "oxidized_cut_copper", label: "Old copper", top: "oxidized_cut_copper", side: "oxidized_cut_copper" },
    { block: "pumpkin", label: "Pumpkin", top: "pumpkin_side", side: "pumpkin_side" },
    { block: "lantern", label: "Lantern", top: "lantern", side: "lantern", flat: true },
    { block: "tulip", label: "Tulip", top: "tulip", side: "tulip", flat: true },
];

/** What the hotbar says back. The last line whose count has been reached wins. */
const PLACED_LINES: [count: number, line: string][] = [
    [1, "Nice. Very load-bearing."],
    [2, "Two! That's basically a wall."],
    [4, "The neighbours are starting to talk."],
    [6, "You live here now. Those are the rules."],
    [10, "Ten blocks in. You should see the full-size version."],
    [20, "Okay, you clearly need a bigger world. We have one."],
    [50, "Fifty blocks. Please apply, we need you."],
];

export const IDLE_LINE = "Go on, place a block.";
export const PROTECTED_LINE = "That one's not yours to break. No griefing, please.";
export const BROKEN_LINE = "Gone. Nobody saw anything.";

export function placedLine(count: number): string {
    return PLACED_LINES.filter(([from]) => count >= from).at(-1)?.[1] ?? IDLE_LINE;
}

export function returningLine(count: number): string {
    return count === 1 ? "Welcome back. We kept your block." : `Welcome back. We kept your ${count} blocks.`;
}
