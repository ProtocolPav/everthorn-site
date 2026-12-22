import { GROUND } from "@/components/features/landing-page/config/town-spots.ts";

type Spot = [number, number];

export interface Neighbour {
    /** Which look and which colour of the gradient they wear. */
    look: number;
    does: "chats" | "waves" | "walks" | "fishes" | "reads";
    /** Where they stand, or the two places they walk between. */
    at: Spot;
    to?: Spot;
    /** Which way they face, in degrees: 0 towards +z, 90 towards +x. */
    facing: number;
    /** Their name tag, instead of a real player's name. */
    tag: string;
    /** Which part of the tour shows the tag. */
    tagIn: "people" | "quests" | "never";
    height?: number;
}

export const NEIGHBOURS: Neighbour[] = [
    { look: 0, does: "chats", at: [40.4, 51.2], facing: 50, tag: "says hi first", tagIn: "people" },
    { look: 1, does: "waves", at: [43.8, 52], facing: 20, tag: "“almost done” since March", tagIn: "people" },
    { look: 2, does: "chats", at: [47.4, 50.2], facing: -40, tag: "14 dogs, no regrets", tagIn: "people" },
    { look: 6, does: "chats", at: [45.6, 44.8], facing: 25, tag: "lost, but happy about it", tagIn: "people" },
    { look: 5, does: "reads", at: [33.4, 38.8], facing: 170, tag: "reading the small print", tagIn: "quests" },
    { look: 3, does: "walks", at: [21.6, 57.5], to: [21.6, 62], facing: 0, tag: "will trade for pumpkins", tagIn: "never" },
    { look: 4, does: "fishes", at: [66.2, 42], facing: 110, height: GROUND + 0.5, tag: "just here to fish", tagIn: "never" },
];

/** Dogs, sitting next to their owner. */
export const DOGS: { at: Spot; facing: number }[] = [
    { at: [48.9, 50.6], facing: -10 },
    { at: [48.3, 52], facing: 30 },
    { at: [49, 48.9], facing: -40 },
];

/** Who comes round when your house is done, left to right. Together they wear the whole gradient. */
export const HOUSEWARMING: { look: number; at: Spot }[] = [
    { look: 0, at: [51, 60] },
    { look: 1, at: [52.3, 60.3] },
    { look: 2, at: [53.6, 60] },
    { look: 3, at: [57.2, 60.2] },
    { look: 4, at: [58.5, 60] },
    { look: 5, at: [59.7, 60.3] },
    { look: 6, at: [60.4, 59] },
];
export const YOU = { look: 7, at: [55.4, 60] as Spot };

/** The way in for guests: along the road, then through the gate. */
export const GUEST_PATH: Spot[] = [[43, 54], [43, 60], [50, 60]];
