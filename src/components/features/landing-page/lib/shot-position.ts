import { SHOT_NAMES, SHOTS } from "@/components/features/landing-page/config/town-shots.ts";
import { mixShots, type Shot } from "@/components/features/landing-page/lib/town-camera.ts";
import { clamp, smooth } from "@/components/features/landing-page/lib/town-math.ts";

/** How much of the way between two stops the camera rests at either end. */
const REST = 0.18;

/** Where the page is on the tour: 0 at the first stop, 1 at the second, and so on. */
export function tourPosition(scroll: number, stops: number[]): number {
    if (stops.length === 0 || scroll <= stops[0]) return 0;
    for (let i = 0; i < stops.length - 1; i++) {
        if (scroll < stops[i + 1]) return i + (scroll - stops[i]) / Math.max(1, stops[i + 1] - stops[i]);
    }
    return stops.length - 1;
}

/** The camera for a tour position. `still` cuts from stop to stop instead of travelling. */
export function shotAt(position: number, tall: boolean, still: boolean): Shot {
    const from = Math.min(SHOT_NAMES.length - 2, Math.floor(position));
    const part = position - from;
    const [a, b] = [SHOTS[SHOT_NAMES[from]], SHOTS[SHOT_NAMES[from + 1]]].map((framing) => (tall ? framing.tall : framing.wide));
    if (still) return part < 0.5 ? a : b;
    return mixShots(a, b, smooth(clamp((part - REST) / (1 - REST * 2))));
}

const PLOT_STOP = SHOT_NAMES.indexOf("plot");

/** How much of your house stands, 0 to 1: it is built on the way from the empty plot to the finished home. */
export function houseProgress(position: number, still: boolean): number {
    const part = position - PLOT_STOP;
    if (still) return part < 0.5 ? 0 : 1;
    return clamp((part - 0.12) / 0.74);
}

/** True in the second half of the page, where the neighbours have moved from the square to your plot. */
export function isAtPlot(position: number): boolean {
    return position > PLOT_STOP - 0.5;
}
