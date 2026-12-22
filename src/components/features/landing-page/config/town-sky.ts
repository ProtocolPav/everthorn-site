import { mix, mixVec, type Vec3 } from "@/components/features/landing-page/lib/town-math.ts";

/** The light at one time of day. Colours are linear and can go above 1. */
export interface Daylight {
    /** Towards the sun, or the moon at night. */
    sun: Vec3;
    sunColour: Vec3;
    skyColour: Vec3;
    groundColour: Vec3;
    /** How strongly lanterns and windows shine. */
    lamps: number;
}

const DAWN: Daylight = { sun: [-0.42, 0.5, 0.86], sunColour: [2.9, 1.78, 1.12], skyColour: [0.72, 0.6, 0.98], groundColour: [0.42, 0.26, 0.34], lamps: 0.85 };
const DAY: Daylight = { sun: [0.36, 0.86, 0.62], sunColour: [2.75, 2.5, 2.1], skyColour: [0.62, 0.8, 1.15], groundColour: [0.36, 0.34, 0.3], lamps: 0.12 };
const SUNSET: Daylight = { sun: [0.9, 0.4, 0.34], sunColour: [3.1, 1.42, 0.66], skyColour: [0.66, 0.46, 0.74], groundColour: [0.4, 0.22, 0.24], lamps: 1 };
const NIGHT: Daylight = { sun: [0.5, 0.8, 0.4], sunColour: [0.2, 0.27, 0.56], skyColour: [0.13, 0.16, 0.38], groundColour: [0.06, 0.06, 0.13], lamps: 2.3 };

const HOURS = [DAWN, DAY, SUNSET, NIGHT, DAWN];

export function daylightAt(hour: number): Daylight {
    const from = Math.min(HOURS.length - 2, Math.max(0, Math.floor(hour)));
    const [a, b, t] = [HOURS[from], HOURS[from + 1], Math.min(1, Math.max(0, hour - from))];
    return {
        sun: mixVec(a.sun, b.sun, t),
        sunColour: mixVec(a.sunColour, b.sunColour, t),
        skyColour: mixVec(a.skyColour, b.skyColour, t),
        groundColour: mixVec(a.groundColour, b.groundColour, t),
        lamps: mix(a.lamps, b.lamps, t),
    };
}

/** The sky behind the town, one gradient per hour; the page fades between them. The last stop meets the page's background. */
export const SKIES = {
    dawn: "linear-gradient(180deg, #1a1740 0%, #3f3478 20%, #8a5b9c 40%, #e8938f 56%, #ffcfa0 66%, #d98f95 76%, #5f3f70 89%, #1d1633 100%)",
    day: "linear-gradient(180deg, #2f6db3 0%, #5b9fdb 30%, #a5d6f2 58%, #dff2fb 72%, #8fbfe0 86%, #35507f 100%)",
    sunset: "linear-gradient(180deg, #251b4c 0%, #6b356f 24%, #c9566f 46%, #ff9a62 62%, #ffc988 70%, #b45a6c 82%, #2c1a38 100%)",
    night: "linear-gradient(180deg, #06061a 0%, #0d0d2c 34%, #1d1b48 62%, #2a2556 72%, #14122e 88%, #060609 100%)",
} as const;
