import { describe, expect, it } from "vitest";

import { mergeToggles, toSavedToggles } from "@/components/features/map/lib/toggles";
import type { Toggle } from "@/components/features/map/types";

const DEFAULTS: Toggle[] = [
    { id: "projects", name: "Projects", image: "/project.png", visible: true },
    { id: "regions", name: "Regions", image: "/regions.png", visible: true },
];

describe("mergeToggles", () => {
    it("restores saved choices", () => {
        const saved = toSavedToggles([{ ...DEFAULTS[0], visible: false }]);
        expect(mergeToggles(DEFAULTS, saved)[0]).toEqual({ ...DEFAULTS[0], visible: false });
    });

    it("ignores everything else in older saves", () => {
        const saved = [{ id: "regions", name: "Old", image: "/shop.png", visible: false, label_visible: true }];
        expect(mergeToggles(DEFAULTS, saved)[1]).toEqual({ ...DEFAULTS[1], visible: false });
    });

    it("keeps defaults for entries that were never saved, and for broken saves", () => {
        expect(mergeToggles(DEFAULTS, [{ id: "projects", visible: false }])[1]).toBe(DEFAULTS[1]);
        expect(mergeToggles(DEFAULTS, [null])).toEqual(DEFAULTS);
        expect(mergeToggles(DEFAULTS, "nope")).toBe(DEFAULTS);
    });
});
