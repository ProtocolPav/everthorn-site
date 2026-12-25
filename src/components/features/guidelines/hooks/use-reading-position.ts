import * as React from "react";

import { CHAPTER_IDS, type ChapterId } from "../config/chapters";
import { readingPosition } from "../lib/road-plan";

/** The line the reader is at: this far down the screen. */
const READING_LINE = 0.35;

/**
 * Which chapter is being read. `onMove` also gets the exact position on every scroll, to move something
 * along with the reader without rendering again.
 */
export function useReadingPosition(onMove?: (position: number) => void): ChapterId {
    const [current, setCurrent] = React.useState<ChapterId>(CHAPTER_IDS[0]);
    const move = React.useEffectEvent((position: number) => onMove?.(position));

    React.useEffect(() => {
        let frame = 0;
        const measure = () => {
            frame = 0;
            const line = window.innerHeight * READING_LINE;
            const boxes = CHAPTER_IDS.flatMap((id) => document.getElementById(id)?.getBoundingClientRect() ?? []);
            if (boxes.length !== CHAPTER_IDS.length) return;
            const position = readingPosition(
                boxes.map((box) => box.top - line),
                boxes[boxes.length - 1].bottom - line,
            );
            setCurrent(CHAPTER_IDS[Math.min(Math.floor(position), CHAPTER_IDS.length - 1)]);
            move(position);
        };
        const schedule = () => {
            frame ||= requestAnimationFrame(measure);
        };

        measure();
        window.addEventListener("scroll", schedule, { passive: true });
        // Also when images arrive or the window changes size
        const observer = new ResizeObserver(schedule);
        observer.observe(document.body);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("scroll", schedule);
            observer.disconnect();
        };
    }, []);

    return current;
}
