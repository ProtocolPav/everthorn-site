import { drawSprite, type Palette, type Sprite } from "./pixel-art";
import type { ThornyPose } from "./thorny-moves";

/** The size of the picture, with room above for a hop and hearts. */
export const THORNY_SIZE = { width: 30, height: 33 };

/** D outline and thorns, G body, S shade, L leaf, W teeth, K inside of the mouth, R and r rose, Y its middle. */
const COLORS: Palette = {
    D: "#0f661c",
    G: "#1fa52b",
    S: "#158420",
    L: "#4cc94a",
    W: "#dcffd8",
    K: "#06240b",
    R: "#ea3a42",
    r: "#a31724",
    Y: "#ffd66e",
};
const CUP_COLORS: Palette = { w: "#f7f1ea", R: "#ff5e5b" };
const HEART_COLORS: Palette = { p: "#ff7d9c" };
const COFFEE = "#c58a55";

const BODY: Sprite = [
    "......DDDDDD......",
    "....DDLLLLLLDD....",
    "...DLLLLLLGGGGD...",
    "..DLLGGGGGGGGGGD..",
    ".DGGGGGGGGGGGGGGD.",
    ".DGGGGGGGGGGGGGGD.",
    "DGGGGGGGGGGGGGGGGD",
    "DGGGGGGGGGGGGGGGGD",
    "DGGGGGGGGGGGGGGGGD",
    "DGGGGGGGGGGGGGGGGD",
    "DGGGGGGGGGGGGGGGGD",
    "DSGGGGGGGGGGGGGGGD",
    ".DSSGGGGGGGGGGGSD.",
    ".DSSSSGGGGGGGSSSD.",
    "..DSSSSSSSSSSSSD..",
    "...DSSSSSSSSSSD...",
    "....DDSSSSSSDD....",
    "......DDDDDD......",
];
/** On the outline of the body, one every other step around it. */
const THORNS = [
    [7, -1], [10, -1], [4, 0], [13, 0], [2, 2], [15, 2], [1, 3], [16, 3],
    [-1, 6], [18, 6], [-1, 8], [18, 8], [-1, 10], [18, 10], [0, 12], [17, 12],
    [1, 14], [16, 14], [2, 15], [15, 15], [4, 17], [13, 17], [7, 18], [10, 18],
];
const EAR: Sprite = [".....DD", "...DDLD", ".DDLLLD", "DLLLLD.", ".DLLLD.", "..DLLD.", "...DD.."];
/** The top of the grin stays put and the jaw slides down from it. Shut, the two rows of teeth lock together. */
const GRIN_TOP: Sprite = ["DDD........DDD", "DWWDDDDDDDDWWD", "DWWWWWWWWWWWWD", "D.WWW.WWW.WWWD", "...W...W...W.."];
const JAW: Sprite = ["DW...W...W...D", ".DW.WWW.WWW.D.", "..DDWWWWWWDD..", "....DDDDDD...."];
const LEGS = [3, 6, 10, 13];
/** From the body to the rose. */
const TAIL = [[17, 13], [18, 14], [19, 14], [20, 13], [20, 12]];
const ROSEBUD: Sprite = [".RR", "RRr", ".r."];
const ROSE: Sprite = [".RR.", "RYrR", "RrRR", ".RR."];
const CUP: Sprite = ["wwwwww.", "wRwRwww", "wRRRw.w", "wwRwwww", ".wwww.."];
const HEART: Sprite = ["p.p", "ppp", ".p."];

/** Where the body stands in the picture. */
const BODY_X = 5;
const BODY_Y = 11;
const GROUND_Y = BODY_Y + 21;

/** Draws one frame of Thorny. */
export function drawThorny(ctx: CanvasRenderingContext2D, pose: ThornyPose) {
    const top = BODY_Y - pose.up;
    const mouthX = BODY_X + 2;
    const mouthY = top + 4;

    function fill(x: number, y: number, width: number, height: number, color: string) {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, width, height);
    }

    /** In an arc from the top left corner into the mouth. */
    function drawCup(progress: number) {
        const to = progress * progress * (3 - 2 * progress);
        const from = 1 - to;
        const x = from * from * -8 + 2 * from * to * 4 + to * to * (mouthX + 3.5);
        const y = from * from * 5 + 2 * from * to * -7 + to * to * (mouthY + 3.2);
        drawSprite(ctx, CUP, x, y, CUP_COLORS);
    }

    ctx.clearRect(0, 0, THORNY_SIZE.width, THORNY_SIZE.height);

    for (const x of LEGS) {
        const legTop = top + 15;
        fill(BODY_X + x, legTop, 1, GROUND_Y - pose.feetUp - legTop, COLORS.G);
        fill(BODY_X + x + 1, legTop, 1, GROUND_Y - pose.feetUp - legTop, COLORS.D);
    }

    TAIL.forEach(([x, y], part) => {
        const next = Math.min(TAIL.length - 1, part + 1);
        const isUpright = next !== part && TAIL[next][0] === x;
        fill(BODY_X + x, top + y - pose.tail[part], 1, isUpright ? 1 + Math.abs(pose.tail[next] - pose.tail[part]) : 1, COLORS.G);
    });
    const tip = pose.tail[TAIL.length - 1];
    drawSprite(ctx, pose.isRoseOpen ? ROSE : ROSEBUD, BODY_X + 19, top + 9 - tip - (pose.isRoseOpen ? 1 : 0), COLORS);

    drawSprite(ctx, EAR, BODY_X + 12, top - 3 + pose.ears, COLORS);
    drawSprite(ctx, EAR, BODY_X - 2, top - 1 + pose.ears, COLORS, true);
    for (const [x, y] of THORNS) fill(BODY_X + x, top + y, 1, 1, COLORS.D);
    drawSprite(ctx, BODY, BODY_X, top, COLORS);

    fill(mouthX + 1, mouthY + 3, 12, 2 + pose.jaw, COLORS.K);
    fill(mouthX, mouthY + 3, 1, 1 + pose.jaw, COLORS.D);
    fill(mouthX + 13, mouthY + 3, 1, 1 + pose.jaw, COLORS.D);
    fill(mouthX + 2, mouthY + 5, 10, 1 + pose.jaw, COLORS.K);
    // The cup goes in behind the teeth
    const isCupInside = pose.cup !== null && pose.cup > 0.86;
    if (pose.cup !== null && isCupInside) drawCup(pose.cup);
    drawSprite(ctx, JAW, mouthX, mouthY + 4 + pose.jaw, COLORS);
    drawSprite(ctx, GRIN_TOP, mouthX, mouthY, COLORS);
    if (pose.cup !== null && !isCupInside) drawCup(pose.cup);

    for (const crumb of pose.crumbs) {
        ctx.globalAlpha = crumb.opacity;
        fill(crumb.x, crumb.y, 1, 1, crumb.isCup ? CUP_COLORS.w : COFFEE);
    }
    for (const heart of pose.hearts) {
        ctx.globalAlpha = heart.opacity;
        drawSprite(ctx, HEART, heart.x, heart.y, HEART_COLORS);
    }
    ctx.globalAlpha = 1;
}
