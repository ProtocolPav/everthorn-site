import { describe, expect, it } from "vitest";
import {
    EMPTY_INTERACTION_FILTERS,
    areaBox,
    areaLabel,
    countMoreFilters,
    dedupeInteractions,
    dayHeading,
    groupByDay,
    hasInteractionFilters,
    filtersFromSearch,
    parseCorner,
    searchFromFilters,
    toInteractionParams,
    withAreaBox,
} from "@/components/features/activity/lib/interaction-filters.ts";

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

describe("time presets", () => {
    it("count back from now and win over a custom window", () => {
        const now = Date.UTC(2026, 11, 21, 12, 0);
        const params = toInteractionParams({ ...EMPTY_INTERACTION_FILTERS, since: "1h", after: "2020-01-01T00:00:00.000Z" }, 40, now);
        expect(params.time_start).toBe("2026-12-21T11:00:00.000Z");
        expect(params.time_end).toBeUndefined();
    });
});

describe("URL round trip", () => {
    it("keeps every filter and leaves out empty ones", () => {
        const filters = {
            ...EMPTY_INTERACTION_FILTERS,
            search: "%planks",
            types: ["place" as const, "mine" as const],
            dimensions: ["minecraft:nether"],
            thornyIds: [1121, 1042],
            from: ["-900", "60", "1400"] as [string, string, string],
            to: ["-860", "80", "1450"] as [string, string, string],
            since: "24h" as const,
        };
        const search = searchFromFilters(filters);
        expect(search).toEqual({
            q: "%planks",
            action: ["place", "mine"],
            dim: ["minecraft:nether"],
            player: [1121, 1042],
            from: "-900,60,1400",
            to: "-860,80,1450",
            since: "24h",
            after: undefined,
            before: undefined,
        });
        expect(filtersFromSearch(search)).toEqual(filters);
        expect(Object.values(searchFromFilters(EMPTY_INTERACTION_FILTERS)).every((value) => value === undefined)).toBe(true);
    });

    it("drops values it doesn't know", () => {
        expect(filtersFromSearch({ action: ["fly" as never, "die"], since: "1y" as never }).types).toEqual(["die"]);
        expect(filtersFromSearch({ since: "1y" as never }).since).toBe("");
    });
});

describe("dedupeInteractions", () => {
    it("keeps the first copy when pages overlap", () => {
        const rows = [{ interaction_id: 3 }, { interaction_id: 2 }, { interaction_id: 2 }, { interaction_id: 1 }, { interaction_id: 3 }];
        expect(dedupeInteractions(rows).map((row) => row.interaction_id)).toEqual([3, 2, 1]);
    });
});

describe("time windows", () => {
    it("rounds a preset's start to the minute so the cache is reused", () => {
        const filters = { ...filtersFromSearch({}), since: "1h" as const };
        const a = toInteractionParams(filters, 50, Date.UTC(2026, 11, 21, 12, 30, 10));
        const b = toInteractionParams(filters, 50, Date.UTC(2026, 11, 21, 12, 30, 50));
        expect(a.time_start).toBe("2026-12-21T11:30:00.000Z");
        expect(b.time_start).toBe(a.time_start);
    });
});

describe("area", () => {
    const typed = { ...EMPTY_INTERACTION_FILTERS, from: ["40", "80", "-5"] as [string, string, string], to: ["-20", "60", "60"] as [string, string, string] };

    it("asks for the lowest corner first, because the API finds nothing otherwise", () => {
        expect(toInteractionParams(typed, 40)).toMatchObject({ coordinates: [-20, 60, -5], coordinates_end: [40, 80, 60] });
    });

    it("is drawn from above, in one dimension and as high as the world", () => {
        const box = { west: 1, north: 2, east: 3, south: 4 };
        const drawn = { ...EMPTY_INTERACTION_FILTERS, ...withAreaBox(EMPTY_INTERACTION_FILTERS, box, "minecraft:nether") };
        expect(drawn).toMatchObject({ from: ["1", "-64", "2"], to: ["3", "320", "4"], dimensions: ["minecraft:nether"] });
        expect(areaBox(drawn)).toEqual(box);
        expect(areaLabel(drawn)).toBe("1, 2 → 3, 4");
    });

    it("keeps a height that was typed, and can be removed", () => {
        expect(withAreaBox(typed, areaBox(typed), "minecraft:overworld")).toMatchObject({ from: ["-20", "60", "-5"], to: ["40", "80", "60"] });
        expect(areaLabel(typed)).toBe("40, 80, -5 → -20, 60, 60");
        expect(areaBox({ ...typed, ...withAreaBox(typed, null, "minecraft:overworld") })).toBeNull();
    });
});
