import type { RoadTile } from "./road-plan";

/** Screen pixels per pixel of the road. */
export const PIXEL = 3;
/** Minecraft's dirt path and grass. */
const COLORS = {
    road: { light: "#aa9059", base: "#a08650", dark: "#94794a" },
    grass: { light: "#4f8f45", base: "#4f8f45", dark: "#3f7a3a" },
};
/** The road that's still ahead, readable on light and dark. */
const AHEAD_COLOR = "#808080";

/** Draws a road, one canvas pixel per tile: in colour once it's built, or as a grey outline of what's ahead. */
export function drawRoad(canvas: HTMLCanvasElement, tiles: readonly RoadTile[], columns: number, rows: number, isBuilt: boolean) {
    canvas.width = columns;
    canvas.height = rows;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    for (const { x, y, kind, tone } of tiles) {
        if (!isBuilt && kind === "grass") continue;
        ctx.fillStyle = isBuilt ? COLORS[kind][tone] : AHEAD_COLOR;
        ctx.fillRect(x, y, 1, 1);
    }
}
