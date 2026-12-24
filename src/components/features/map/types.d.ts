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

export interface Region {
    id: string;
    name: string;
    /** A hex colour. */
    color: string;
    /** Its border, as Minecraft `[x, z]`. */
    polygon: [number, number][];
}
