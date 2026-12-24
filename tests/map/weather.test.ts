import { describe, expect, it } from "vitest";

import {
    NO_WEATHER,
    STRIKE_SECONDS,
    WEATHER_LOOKS,
    cloudOpacity,
    isWeather,
    mixLooks,
    nextStrikeIn,
    shadowOpacity,
    strikeLight,
    windSpeed,
} from "@/components/features/map/lib/weather";

describe("weather", () => {
    it("only accepts weather it knows", () => {
        expect(isWeather("thunder")).toBe(true);
        for (const value of [null, "snow", "toString", 1]) expect(isWeather(value)).toBe(false);
    });

    it("flows from one weather into the next", () => {
        expect(mixLooks(NO_WEATHER, WEATHER_LOOKS.rain, 0)).toEqual(NO_WEATHER);
        expect(mixLooks(NO_WEATHER, WEATHER_LOOKS.rain, 0.5).rain).toBeCloseTo(WEATHER_LOOKS.rain.rain / 2);
    });

    it("clears the clouds and their shadows while zooming in", () => {
        expect(cloudOpacity(2)).toBeLessThan(cloudOpacity(4));
        for (const resolution of [1, 1 / 4, 1 / 64]) {
            expect(cloudOpacity(resolution)).toBe(0);
            expect(shadowOpacity(resolution)).toBe(0);
        }
        // They never hide the land completely
        expect(cloudOpacity(32)).toBeLessThan(1);
    });

    it("keeps the wind gentle at every zoom", () => {
        expect(windSpeed(1 / 64)).toBeGreaterThan(0);
        expect(windSpeed(32)).toBeLessThanOrEqual(40);
    });

    it("flashes once per strike, far enough apart to be safe", () => {
        const ages = Array.from({ length: 20 }, (_, i) => strikeLight((i / 20) * STRIKE_SECONDS));
        expect(ages).toEqual([...ages].sort((a, b) => b - a));
        expect(strikeLight(STRIKE_SECONDS)).toBe(0);
        expect(strikeLight(-Infinity)).toBe(0);
        expect(nextStrikeIn(0)).toBeGreaterThan(STRIKE_SECONDS * 3);
    });
});
