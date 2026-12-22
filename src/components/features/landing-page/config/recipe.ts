/** Pictures drawn as text: one character per pixel, coloured by the palette. A dot is see-through. */
export interface PixelPicture {
    rows: string[];
    palette: Record<string, string>;
}

const DISCORD: PixelPicture = {
    palette: { a: "#8ea1ff", b: "#1f2350" },
    rows: [
        "............",
        "...aa..aa...",
        "..aaaaaaaa..",
        ".aaaaaaaaaa.",
        ".aaaaaaaaaa.",
        ".aabbaabbaa.",
        "aaabbaabbaaa",
        "aaaaaaaaaaaa",
        "aaaaaaaaaaaa",
        ".aa.aaaa.aa.",
        ".aaa....aaa.",
        "............",
    ],
};

const NAME_TAG: PixelPicture = {
    palette: { k: "#4a3a22", w: "#e9dcc0", d: "#8c7650", s: "#c9b78e" },
    rows: [
        "............",
        "kk..........",
        "s.k.kkkkkkk.",
        ".s.kwwwwwwwk",
        "..kwkwwwwwwk",
        "..kwwdddddwk",
        "..kwkwwwwwwk",
        "..kwwddddwwk",
        "...kwwwwwwwk",
        "....kkkkkkk.",
        "............",
        "............",
    ],
};

const HEART: PixelPicture = {
    palette: { k: "#2a0a10", r: "#ff3b45", l: "#ff9aa0", d: "#b8141f" },
    rows: [
        "............",
        "..kkk.kkk...",
        ".krrrkrrrk..",
        "krllrrrrrrk.",
        "krlrrrrrrrk.",
        "krrrrrrrrdk.",
        ".krrrrrrdk..",
        "..krrrrdk...",
        "...krrdk....",
        "....kdk.....",
        ".....k......",
        "............",
    ],
};

const SAPLING: PixelPicture = {
    palette: { g: "#5cae3a", d: "#3c7a26", l: "#8bd35f", b: "#7a5530", k: "#553a20" },
    rows: [
        ".....lg.....",
        "...lgggd....",
        "..lgdgglgd..",
        "..ggglgggd..",
        ".lgdgggdggd.",
        ".ggggdggggd.",
        "..dgbggbgd..",
        "...ddbbdd...",
        ".....bk.....",
        "....dbk.....",
        ".....bk.....",
        ".....bk.....",
    ],
};

interface Ingredient {
    name: string;
    text: string;
    /** The game itself is drawn as a grass block instead of a picture. */
    picture: PixelPicture | "grass";
    /** Its place in the crafting grid, 0 to 8. */
    cell: number;
}

/** What it takes to join, laid out as a house: a roof, two walls and a door. */
export const INGREDIENTS: Ingredient[] = [
    { name: "Minecraft Bedrock", text: "The version on consoles, phones and Windows.", picture: "grass", cell: 1 },
    { name: "A Discord account", text: "It's where we chat, and how we'll reach you.", picture: DISCORD, cell: 3 },
    { name: "Your Xbox gamertag", text: "It goes on the whitelist, with your name on it.", picture: NAME_TAG, cell: 5 },
    { name: "Good manners", text: "No griefing, no stealing. But you knew that.", picture: HEART, cell: 6 },
    { name: "A first little project", text: "Everyone starts small. A shed counts.", picture: SAPLING, cell: 8 },
];

/** From the application to the first night in the world. */
export const JOINING_STEPS: { title: string; text: string }[] = [
    { title: "Apply here on the site", text: "Sign in with Discord and tell us a little about yourself." },
    { title: "Hear back on Discord", text: "Real people read every application. If it's a yes, we'll message you." },
    { title: "Add your gamertag", text: "Run /profile view on Discord, fill in your gamertag, and give a Community Manager a nudge to whitelist you." },
    { title: "Come on in", text: "Add PlayEverthorn as a friend on Xbox and join from your Friends tab. On a PC, play.everthorn.net works too." },
];
