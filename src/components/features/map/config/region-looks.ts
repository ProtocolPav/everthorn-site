import type { Region, RegionStyle } from "@/components/features/map/types";

const look = (id: string, label: string, style: Omit<RegionStyle, "line_color">) => ({ id, label, style: { ...style, line_color: null } satisfies RegionStyle });

/** Looks to start from. Every detail can be changed after. */
export const REGION_LOOKS = [
    look("natural", "Natural", { line: "solid", width: 2, fill: "glow", strength: 1, wander: 16 }),
    look("exact", "Exact", { line: "solid", width: 2, fill: "plain", strength: 1, wander: 0 }),
    look("bold", "Bold", { line: "solid", width: 4, fill: "glow", strength: 1.7, wander: 16 }),
    look("rugged", "Rugged", { line: "solid", width: 3, fill: "glow", strength: 1.2, wander: 40 }),
    look("realm", "Realm", { line: "double", width: 2, fill: "plain", strength: 0.8, wander: 8 }),
    look("halo", "Halo", { line: "none", width: 2, fill: "edge", strength: 1.8, wander: 16 }),
    look("disputed", "Disputed", { line: "dashed", width: 3, fill: "striped", strength: 1, wander: 8 }),
    look("protected", "Protected", { line: "solid", width: 2, fill: "crossed", strength: 0.8, wander: 0 }),
    look("speckled", "Speckled", { line: "solid", width: 2, fill: "dotted", strength: 1.2, wander: 16 }),
    look("trail", "Trail", { line: "dotted", width: 3, fill: "plain", strength: 0.7, wander: 16 }),
    look("outline", "Outline", { line: "solid", width: 3, fill: "none", strength: 1, wander: 8 }),
    look("quiet", "Quiet", { line: "dashed", width: 1, fill: "none", strength: 1, wander: 16 }),
];

/** How far the wander of a border goes, in blocks. */
export const MOST_WANDER = 48;

/** What a new region starts with. */
export const NEW_REGION: Pick<Region, "style" | "pins" | "name_spot" | "name_size"> = {
    style: REGION_LOOKS[0].style,
    pins: "own",
    name_spot: null,
    name_size: 1,
};
