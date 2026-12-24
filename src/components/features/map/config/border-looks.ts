type Colour = readonly [number, number, number];

/** What a world's edge disappears into. Where that edge is comes from the API (`use-world-border.ts`). */
export interface BorderLook {
    /** Over how many blocks before the border it thickens. */
    depth: number;
    /** Its highest parts, its lowest parts, and far away from the world. */
    lit: Colour;
    shade: Colour;
    far: Colour;
    /** Single blocks in it that glow now and then. */
    spark?: Colour;
    /** Beyond it, stars come out at night. */
    hasStars?: boolean;
    /** Blocks per second. */
    drift?: number;
}

/** For each map layer. */
export const BORDER_LOOKS: Record<string, BorderLook> = {
    // Clouds, lit by the sun
    overworld: { depth: 220, lit: [250, 252, 255], shade: [176, 196, 222], far: [58, 82, 120], hasStars: true },
    // The dark between the rocks
    subway: { depth: 220, lit: [58, 58, 64], shade: [34, 34, 39], far: [12, 12, 15], drift: 0 },
    // Smoke with embers in it
    nether: { depth: 260, lit: [98, 34, 28], shade: [52, 16, 15], far: [22, 7, 8], spark: [255, 138, 48], drift: 5 },
    // The void, with a few far lights
    the_end: { depth: 320, lit: [74, 52, 104], shade: [38, 26, 60], far: [12, 8, 22], spark: [214, 170, 255], drift: 3 },
};
