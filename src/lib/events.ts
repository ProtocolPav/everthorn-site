import { format } from "date-fns";

import type { EventData } from "@/config/events.ts";

type EventDates = Pick<EventData, "startTime" | "endTime">;

export function isEventLive(event: EventDates, now: Date): boolean {
    return now >= event.startTime && now <= event.endTime;
}

/** The event to put first: one that is on now, else the next one to start. */
export function getFeaturedEvent<T extends EventDates>(events: T[], now: Date): T | null {
    const live = events.find((event) => isEventLive(event, now));
    if (live) return live;

    const upcoming = events.filter((event) => event.startTime > now);
    return upcoming.sort((a, b) => a.startTime.getTime() - b.startTime.getTime())[0] ?? null;
}

/** For the header's menu: one event to show big (the last one, when nothing is on or coming up) and the latest past ones. */
export function getMenuEvents<T extends EventDates & Pick<EventData, "hidden">>(
    events: T[],
    now: Date,
    pastCount: number,
): { main: T | null; past: T[] } {
    const shown = events.filter((event) => !event.hidden);
    const past = shown.filter((event) => event.endTime < now).sort((a, b) => b.endTime.getTime() - a.endTime.getTime());
    const main = getFeaturedEvent(shown, now) ?? past.shift() ?? null;
    return { main, past: past.slice(0, pastCount) };
}

/** "Live until 31 December", "Starts 3 January" or "Ended 1 November". */
export function eventStatusText(event: EventDates, now: Date): string {
    const day = (date: Date) => format(date, "d MMMM");
    if (isEventLive(event, now)) return `Live until ${day(event.endTime)}`;
    return event.startTime > now ? `Starts ${day(event.startTime)}` : `Ended ${day(event.endTime)}`;
}
