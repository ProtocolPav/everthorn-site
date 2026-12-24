import { describe, expect, it } from "vitest";

import { DAY, NOON, clockTime, fromMidnight, isPlainDay, sinceMidnight, skyAt, ticksBetween } from "@/components/features/map/lib/daylight";

const MIDNIGHT = 18000;

describe("daylight", () => {
    it("leaves the map alone by day, and only then", () => {
        expect(isPlainDay(skyAt(NOON))).toBe(true);
        for (const time of [0, 12500, MIDNIGHT]) expect(isPlainDay(skyAt(time))).toBe(false);
        expect(skyAt(MIDNIGHT).lights).toBe(1);
    });

    it("has no jumps, also not from one day to the next", () => {
        for (let time = 0; time < DAY; time += 20) {
            const [now, next] = [skyAt(time), skyAt(time + 20)];
            now.tint.forEach((part, i) => expect(Math.abs(part - next.tint[i])).toBeLessThan(6));
            expect(Math.abs(now.lights - next.lights)).toBeLessThan(0.03);
        }
    });

    it("takes any number of ticks", () => {
        expect(skyAt(NOON + DAY * 3)).toEqual(skyAt(NOON));
        expect(skyAt(NOON - DAY)).toEqual(skyAt(NOON));
    });

    it("goes the short way round", () => {
        expect(ticksBetween(23000, 1000)).toBe(2000);
        expect(ticksBetween(1000, 23000)).toBe(-2000);
        expect(ticksBetween(5000, 8000)).toBe(3000);
    });

    it("tells the time like a clock", () => {
        expect(clockTime(0)).toBe("06:00");
        expect(clockTime(NOON)).toBe("12:00");
        expect(clockTime(MIDNIGHT)).toBe("00:00");
        expect(clockTime(12500)).toBe("18:30");
        expect(fromMidnight(sinceMidnight(12345))).toBe(12345);
    });
});
