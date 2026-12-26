import { describe, expect, it } from "vitest";

import { getEventStatus, getFeaturedEvent, getMenuEvents, isEventLive } from "@/lib/events.ts";

const NOW = new Date(2026, 11, 20, 12);

function event(id: string, start: Date, end: Date, hidden = false) {
    return { id, startTime: start, endTime: end, hidden };
}

const live = event("live", new Date(2026, 11, 13), new Date(2026, 11, 31));
const soon = event("soon", new Date(2027, 0, 3), new Date(2027, 0, 5));
const later = event("later", new Date(2027, 2, 1), new Date(2027, 2, 2));
const recent = event("recent", new Date(2026, 9, 20), new Date(2026, 10, 1));
const older = event("older", new Date(2026, 7, 1), new Date(2026, 7, 8));
const oldest = event("oldest", new Date(2025, 1, 1), new Date(2025, 1, 8));

describe("isEventLive", () => {
    it("counts the first and last moment as live", () => {
        expect(isEventLive(live, live.startTime)).toBe(true);
        expect(isEventLive(live, live.endTime)).toBe(true);
        expect(isEventLive(live, new Date(live.endTime.getTime() + 1))).toBe(false);
    });
});

describe("getFeaturedEvent", () => {
    it("prefers an event that is on now to one that is coming up", () => {
        expect(getFeaturedEvent([soon, live], NOW)).toBe(live);
    });

    it("takes the next one to start when nothing is on", () => {
        expect(getFeaturedEvent([later, recent, soon], NOW)).toBe(soon);
    });

    it("has nothing to feature when every event is over", () => {
        expect(getFeaturedEvent([recent, older], NOW)).toBeNull();
    });
});

describe("getMenuEvents", () => {
    it("shows the live event with the latest past ones beside it", () => {
        expect(getMenuEvents([oldest, live, older, recent], NOW, 2)).toEqual({ main: live, past: [recent, older] });
    });

    it("shows the last event big, and not twice, when nothing is on or coming up", () => {
        expect(getMenuEvents([oldest, older, recent], NOW, 2)).toEqual({ main: recent, past: [older, oldest] });
    });

    it("leaves hidden events out", () => {
        const secret = event("secret", live.startTime, live.endTime, true);
        expect(getMenuEvents([secret, recent], NOW, 2)).toEqual({ main: recent, past: [] });
    });

    it("copes with no events", () => {
        expect(getMenuEvents([], NOW, 2)).toEqual({ main: null, past: [] });
    });
});

describe("getEventStatus", () => {
    it("says when a live event ends, a coming one starts and a past one ended", () => {
        expect(getEventStatus(live, NOW)).toEqual({ label: "Live until", date: live.endTime });
        expect(getEventStatus(soon, NOW)).toEqual({ label: "Starts", date: soon.startTime });
        expect(getEventStatus(recent, NOW)).toEqual({ label: "Ended", date: recent.endTime });
    });
});
