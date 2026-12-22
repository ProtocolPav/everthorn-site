import type { Shot } from "@/components/features/landing-page/lib/town-camera.ts";

/** The stops of the tour, in page order. A section claims one with `data-shot`. */
export const SHOT_NAMES = ["hero", "people", "quests", "events", "plot", "home"] as const;
export type ShotName = (typeof SHOT_NAMES)[number];

interface Framing {
    /** Landscape screens: the subject sits beside the text. */
    wide: Shot;
    /** Phones: the subject sits above the text. */
    tall: Shot;
}

export const SHOTS: Record<ShotName, Framing> = {
    hero: {
        wide: { target: [40, 27, 40], yaw: 45, pitch: 22, width: 110, height: 72, shift: [0.21, -0.17], hour: 0 },
        tall: { target: [41, 27, 42], yaw: 45, pitch: 24, width: 62, height: 122, shift: [0, 0.2], hour: 0 },
    },
    people: {
        wide: { target: [43.6, 29.2, 48.6], yaw: 28, pitch: 13, width: 27, height: 16, shift: [0.32, -0.16], hour: 0.95 },
        tall: { target: [43.6, 27.6, 48.8], yaw: 28, pitch: 14, width: 12.8, height: 24, shift: [0, 0.26], hour: 0.95 },
    },
    quests: {
        wide: { target: [34.6, 28.4, 37.4], yaw: 27, pitch: 11, width: 21, height: 12.5, shift: [-0.36, -0.1], hour: 2 },
        tall: { target: [34.4, 28.2, 37.4], yaw: 27, pitch: 11, width: 10, height: 20, shift: [0, 0.52], hour: 2 },
    },
    events: {
        wide: { target: [42, 36, 38], yaw: 52, pitch: 15, width: 88, height: 54, shift: [0.2, -0.05], hour: 3 },
        tall: { target: [42, 34, 40], yaw: 52, pitch: 17, width: 56, height: 96, shift: [0, 0.22], hour: 3 },
    },
    plot: {
        wide: { target: [55.5, 28.5, 56], yaw: 24, pitch: 20, width: 34, height: 21, shift: [0.3, -0.12], hour: 3.3 },
        tall: { target: [55.5, 28.5, 57], yaw: 24, pitch: 21, width: 16, height: 34, shift: [0, 0.2], hour: 3.25 },
    },
    home: {
        wide: { target: [55.5, 30, 56.5], yaw: 14, pitch: 8, width: 32, height: 19, shift: [0.3, -0.24], hour: 4 },
        tall: { target: [55.5, 29.5, 57], yaw: 20, pitch: 13, width: 15, height: 32, shift: [0, 0.2], hour: 4 },
    },
};
