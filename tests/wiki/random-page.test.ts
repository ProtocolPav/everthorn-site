import { describe, expect, it } from "vitest";

import { pickRandomSlug } from "@/components/features/wiki/lib/random-page.ts";

describe("pickRandomSlug", () => {
    it("can pick the first and the last", () => {
        expect(pickRandomSlug(["a", "b", "c"], null, () => 0)).toBe("a");
        expect(pickRandomSlug(["a", "b", "c"], null, () => 0.999)).toBe("c");
    });

    it("never picks the previous one again", () => {
        for (const roll of [0, 0.5, 0.999]) expect(pickRandomSlug(["a", "b", "c"], "b", () => roll)).not.toBe("b");
    });

    it("repeats the only page there is, and gives null when there are none", () => {
        expect(pickRandomSlug(["a"], "a")).toBe("a");
        expect(pickRandomSlug([], null)).toBeNull();
    });
});
