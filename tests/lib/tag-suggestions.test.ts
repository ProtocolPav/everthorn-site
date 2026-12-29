import { describe, expect, it } from "vitest";

import { knownSpelling, suggestTags } from "@/lib/tag-suggestions.ts";

const TAGS = ["castle", "Spawn", "castle builds", "old castle", "scast"];

describe("suggestTags", () => {
    it("offers the first ones before anything is typed", () => {
        expect(suggestTags("", TAGS, [], 2)).toEqual(["castle", "Spawn"]);
    });

    it("puts tags that start with it before tags with a later word that does", () => {
        expect(suggestTags("Cas", TAGS, [])).toEqual(["castle", "castle builds", "old castle"]);
    });

    it("leaves out chosen tags, however they are spelled", () => {
        expect(suggestTags("", TAGS, ["CASTLE ", "spawn"], 1)).toEqual(["castle builds"]);
    });
});

describe("knownSpelling", () => {
    it("uses the spelling other pages use", () => {
        expect(knownSpelling(" spawn ", TAGS)).toBe("Spawn");
    });

    it("keeps a new tag as typed, without the spaces around it", () => {
        expect(knownSpelling(" Nether Hub ", TAGS)).toBe("Nether Hub");
    });
});
