import {Icon} from "@phosphor-icons/react";

export interface Toggle {
    id: string;
    icon?: Icon;
    /** Image URL, shown instead of `icon`. */
    image?: string;
    name: string;
    visible: boolean;
    /** Layers only: a usual ground height (Y) there, copied with a spot's X and Z. */
    height?: number;
}

/** Minecraft `[x, z]`. */
export type Corner = [number, number];

/** Land with a border around it. */
export interface RegionPart {
    /** In order, without repeating the first corner. */
    outline: Corner[];
    /** Land inside it that isn't part of the region. */
    holes: Corner[][];
}

export interface RegionStyle {
    line: "solid" | "double" | "dashed" | "dotted" | "none";
    /** A hex colour for the line. Without it, the region's own. */
    line_color: string | null;
    /** How thick the line is, in px. */
    width: number;
    fill: "glow" | "edge" | "plain" | "striped" | "crossed" | "dotted" | "none";
    /** How strong the fill is. 1 is normal. */
    strength: number;
    /** How far the border may stray between two corners, in blocks. 0 draws straight lines. */
    wander: number;
}

/**
 * What happens to pins in a region when there are many. `own` groups them within it, `around` with the region
 * it's inside of, and `loose` never groups them.
 */
export type RegionPins = "own" | "around" | "loose";

export interface Region {
    id: string;
    name: string;
    /** A hex colour. */
    color: string;
    /** One, or more for land that isn't connected. */
    parts: RegionPart[];
    style: RegionStyle;
    pins: RegionPins;
    /** The middle of its name. Without it, the map looks for a good spot. */
    name_spot: Corner | null;
    /** 1 is normal, 0 hides the name. */
    name_size: number;
}
