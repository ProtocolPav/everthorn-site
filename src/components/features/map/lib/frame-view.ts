/** What a map in a page shows. The writer picks it, and it stays that way. */
export interface MapFrameView {
    /** The block in the middle. */
    x: number;
    z: number;
    /** A layer of the map, e.g. `nether` or `subway`. */
    layer: string;
    /** On the scale of the `?zoom=` link, for a frame that is `FRAME_WIDTH` wide. */
    zoom: number;
    /** The kinds of pins it shows, by id. */
    pins: string[];
    shape: FrameShape;
    /** Marks the middle with this name. */
    marker?: string;
}

export type FrameShape = "wide" | "normal" | "tall";

/** As wide as the text of a page. */
export const FRAME_WIDTH = 680;

/** The zoom that shows the same land in a frame of another width. */
export function zoomForWidth(zoom: number, width: number): number {
    return zoom + Math.log2(width / FRAME_WIDTH);
}

/** The other way around: what to save for what a frame of this width shows. */
export function zoomFromWidth(zoom: number, width: number): number {
    return Math.round((zoom - Math.log2(width / FRAME_WIDTH)) * 100) / 100;
}
