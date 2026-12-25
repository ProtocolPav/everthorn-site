/** A small picture: one string per row and one letter per pixel, with "." for see-through. */
export type Sprite = readonly string[];
/** The colour each letter of a sprite stands for. */
export type Palette = Readonly<Record<string, string>>;
export type Rgb = readonly [number, number, number];

/** Draws a sprite with its top left corner on a whole pixel. */
export function drawSprite(ctx: CanvasRenderingContext2D, sprite: Sprite, x: number, y: number, palette: Palette, isFlipped = false) {
    const left = Math.round(x);
    const top = Math.round(y);
    sprite.forEach((row, j) => {
        for (let i = 0; i < row.length; i++) {
            if (row[i] === ".") continue;
            ctx.fillStyle = palette[row[i]];
            ctx.fillRect(left + (isFlipped ? row.length - 1 - i : i), top + j, 1, 1);
        }
    });
}

export function mixColors(from: Rgb, to: Rgb, amount: number): Rgb {
    return [0, 1, 2].map((i) => from[i] + (to[i] - from[i]) * amount) as unknown as Rgb;
}

export function toCss([r, g, b]: Rgb): string {
    return `rgb(${Math.trunc(r)} ${Math.trunc(g)} ${Math.trunc(b)})`;
}
