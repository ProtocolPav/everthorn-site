/** Every sprite is this many pixels wide and high. */
export const SPRITE = 16;

type Colour = readonly [number, number, number];

const PALETTE: Record<string, Colour> = {
    "#": [28, 22, 34],
    "d": [66, 48, 78],
    "r": [214, 48, 44],
    "w": [255, 255, 255],
    "g": [255, 208, 92],
    "b": [120, 78, 48],
};

/** Pixel art, row by row. Rows that are left out at the end are empty. */
const ART = {
    batUp: [
        "",
        "",
        "",
        "#..............#",
        "##....#..#....##",
        "###...####...###",
        "####.######.####",
        "##############..",
        ".###r####r####..",
        "..############..",
        "...#..####..#...",
        ".......##.......",
    ],
    batDown: [
        "",
        "",
        "",
        "",
        "......#..#......",
        "......####......",
        "....########....",
        "..#####r#r#####.",
        ".##############.",
        "####.######.####",
        "###...####...###",
        "##.....##.....##",
        "#..............#",
    ],
    reindeerA: [
        "...........#.#..",
        "...........###..",
        "............#.#.",
        "............###.",
        "............####",
        "...........#####",
        "..#.......####..",
        "..############..",
        "...###########..",
        "...##########...",
        "...##......##...",
        "..#.#.....#..#..",
        ".#...#...#....#.",
    ],
    reindeerB: [
        "...........#.#..",
        "...........###..",
        "............#.#.",
        "............###.",
        "............####",
        "...........#####",
        "..#.......####..",
        "..############..",
        "...###########..",
        "...##########...",
        "...##......##...",
        "....##...##.....",
        "......#.#.......",
    ],
    sleigh: [
        "",
        "...###...##.....",
        "..#####.####....",
        ".#######.###....",
        ".#######.##.....",
        ".########.......",
        "#.#######......#",
        "##.#####......##",
        "###############.",
        ".##############.",
        "..############..",
        "...#......#.....",
        "#..#......#...##",
        ".##############.",
    ],
} as const;

export type SpriteName = keyof typeof ART;
const NAMES = Object.keys(ART) as SpriteName[];

/** Its place on the sheet, counted from the left, as the shader writes numbers. */
export const spriteAt = (name: SpriteName) => `${NAMES.indexOf(name)}.0`;

/** How many sprites fit on the sheet. A power of two, for older graphics cards. */
export const SHEET = 2 ** Math.ceil(Math.log2(NAMES.length));

/** All sprites next to each other, as red, green, blue and opacity. */
export function drawSheet() {
    const width = SHEET * SPRITE;
    const pixels = new Uint8Array(width * SPRITE * 4);
    NAMES.forEach((name, place) => {
        ART[name].forEach((row, y) => {
            [...row].forEach((letter, x) => {
                const colour = PALETTE[letter];
                if (colour) pixels.set([...colour, 255], (y * width + place * SPRITE + x) * 4);
            });
        });
    });
    return { width, height: SPRITE, pixels };
}
