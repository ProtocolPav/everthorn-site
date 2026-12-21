import { describe, expect, it } from "vitest";
import {
    EMPTY_INTERACTION_FILTERS,
    countMoreFilters,
    dayHeading,
    groupByDay,
    hasInteractionFilters,
    parseCorner,
    toInteractionParams,
} from "./interaction-filters.ts";

describe("toInteractionParams", () => {
    it("leaves out empty filters", () => {
        expect(toInteractionParams(EMPTY_INTERACTION_FILTERS, 40)).toEqual({ page_size: 40 });
        expect(hasInteractionFilters(EMPTY_INTERACTION_FILTERS)).toBe(false);
    });

    it("sends both corners or neither", () => {
        const half = { ...EMPTY_INTERACTION_FILTERS, from: ["-900", "60", "1400"] as [string, string, string] };
        expect(toInteractionParams(half, 40).coordinates).toBeUndefined();
        expect(countMoreFilters(half)).toBe(0);

        const both = { ...half, to: ["-860", "80", "1450"] as [string, string, string] };
        expect(toInteractionParams(both, 40)).toMatchObject({ coordinates: [-900, 60, 1400], coordinates_end: [-860, 80, 1450] });
        expect(countMoreFilters(both)).toBe(1);
    });

    it("maps search, actions, players and time", () => {
        const params = toInteractionParams(
            {
                ...EMPTY_INTERACTION_FILTERS,
                search: " %planks ",
                types: ["place"],
                thornyIds: [1121],
                after: "2026-12-18T00:00:00.000Z",
            },
            20,
        );
        expect(params).toEqual({
            page_size: 20,
            references: ["%planks"],
            interaction_types: ["place"],
            thorny_ids: [1121],
            time_start: "2026-12-18T00:00:00.000Z",
        });
    });
});

describe("parseCorner", () => {
    it("needs three numbers", () => {
        expect(parseCorner(["1", "2", ""])).toBeNull();
        expect(parseCorner(["1", "x", "3"])).toBeNull();
        expect(parseCorner(["1", "-2", "3"])).toEqual([1, -2, 3]);
    });
});

describe("day grouping", () => {
    it("labels today and yesterday and groups by local day", () => {
        const now = new Date(2026, 11, 20, 14, 0);
        expect(dayHeading(new Date(2026, 11, 20, 9, 0), now)).toMatch(/^Today · /);
        expect(dayHeading(new Date(2026, 11, 19, 23, 0), now)).toMatch(/^Yesterday · /);
        expect(dayHeading(new Date(2026, 11, 17, 9, 0), now)).not.toMatch(/Today|Yesterday/);

        const groups = groupByDay([
            { time: new Date(2026, 11, 20, 13, 0).toISOString() },
            { time: new Date(2026, 11, 20, 9, 0).toISOString() },
            { time: new Date(2026, 11, 19, 21, 0).toISOString() },
        ]);
        expect(groups.map((group) => group.items.length)).toEqual([2, 1]);
    });
});
