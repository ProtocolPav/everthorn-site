/** Tiles across the picture while it loads in. */
const ACROSS = 26;
/** How many flat squares a tile shows before it turns sharp. */
const COARSE = 2;
const SPREAD_MS = 620;
const SHARPEN_MS = 260;

function roll(i: number): number {
    const value = Math.sin(i * 127.1 + 11.7) * 43758.5453;
    return value - Math.floor(value);
}

/** The part of a picture that fills a box, like `object-fit: cover`. */
export function coverCrop(picture: { width: number; height: number }, box: { width: number; height: number }) {
    const scale = Math.max(box.width / picture.width, box.height / picture.height);
    const width = box.width / scale;
    const height = box.height / scale;
    return { x: (picture.width - width) / 2, y: (picture.height - height) / 2, width, height };
}

/**
 * Draws a picture over whatever the canvas shows now, the way the game loads
 * the world: tile by tile from the ground up, first as flat colours and then
 * sharp. Returns a function that stops it where it is.
 */
export function loadInChunks(canvas: HTMLCanvasElement, picture: HTMLImageElement, onDone: () => void): () => void {
    const context = canvas.getContext("2d");
    if (!context) {
        onDone();
        return () => {};
    }
    const { width, height } = canvas;
    const crop = coverCrop({ width: picture.naturalWidth, height: picture.naturalHeight }, canvas);
    const size = Math.ceil(width / ACROSS);
    const down = Math.ceil(height / size);

    const coarse = document.createElement("canvas");
    coarse.width = ACROSS * COARSE;
    coarse.height = down * COARSE;
    const scale = crop.width / width;
    coarse.getContext("2d")?.drawImage(picture, crop.x, crop.y, ACROSS * size * scale, down * size * scale, 0, 0, coarse.width, coarse.height);

    const reach = Math.hypot(ACROSS / 2, down);
    const tiles = Array.from({ length: ACROSS * down }, (_, i) => {
        const [column, row] = [i % ACROSS, Math.floor(i / ACROSS)];
        const distance = Math.hypot(column + 0.5 - ACROSS / 2, down - row) / reach;
        return { column, row, starts: (distance * 0.72 + roll(i) * 0.28) * SPREAD_MS, stage: 0 };
    });

    let frame = 0;
    let began = 0;
    const draw = (now: number) => {
        began ||= now;
        const elapsed = now - began;
        let waiting = false;
        for (const tile of tiles) {
            const [x, y] = [tile.column * size, tile.row * size];
            if (tile.stage === 0 && elapsed >= tile.starts) {
                context.imageSmoothingEnabled = false;
                context.drawImage(coarse, tile.column * COARSE, tile.row * COARSE, COARSE, COARSE, x, y, size, size);
                tile.stage = 1;
            }
            if (tile.stage === 1 && elapsed >= tile.starts + SHARPEN_MS) {
                context.imageSmoothingEnabled = true;
                context.drawImage(picture, crop.x + x * scale, crop.y + y * scale, size * scale, size * scale, x, y, size, size);
                tile.stage = 2;
            }
            waiting ||= tile.stage < 2;
        }
        if (waiting) frame = requestAnimationFrame(draw);
        else onDone();
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
}
