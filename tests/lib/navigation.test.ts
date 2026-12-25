import { describe, expect, it } from "vitest";

import { getNavSection } from "@/config/navigation.ts";

describe("getNavSection", () => {
    it("finds the main page itself and the pages under it", () => {
        expect(getNavSection("/wiki")).toBe("wiki");
        expect(getNavSection("/wiki/spawn-village")).toBe("wiki");
        expect(getNavSection("/events/storage-wars")).toBe("events");
    });

    it("keeps home to the home page", () => {
        expect(getNavSection("/")).toBe("home");
        expect(getNavSection("/privacy")).toBeNull();
    });

    it("doesn't confuse paths that only start with the same letters", () => {
        expect(getNavSection("/wikipedia")).toBeNull();
        expect(getNavSection("/mapping")).toBeNull();
    });
});
