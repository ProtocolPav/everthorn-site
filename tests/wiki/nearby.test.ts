import { describe, expect, it } from "vitest";

import type { PageOut } from "@/api/nexuscore/model";
import { nearbyProjects } from "@/components/features/wiki/lib/nearby.ts";

function page(slug: string, coordinates?: [number, number, number], dimension = "minecraft:overworld"): PageOut {
    return { slug, project: coordinates ? { coordinates, dimension } : null } as unknown as PageOut;
}

const keep = page("keep", [78, 70, -76]);
const pages = [
    page("far", [1200, 60, 900]),
    keep,
    page("village", [103, 70, 59]),
    page("post-office", [57, 250, -22]),
    page("end-hub", [78, 70, -76], "minecraft:the_end"),
    page("guide"),
];

describe("nearbyProjects", () => {
    it("gives the closest projects first, however high they are", () => {
        expect(nearbyProjects(keep, pages, 4).map(({ slug }) => slug)).toEqual(["post-office", "village", "far"]);
    });

    it("stops at the number asked for", () => {
        expect(nearbyProjects(keep, pages, 1)).toHaveLength(1);
    });

    it("has none for a page that isn't a project", () => {
        expect(nearbyProjects(page("guide"), pages, 4)).toEqual([]);
    });
});
