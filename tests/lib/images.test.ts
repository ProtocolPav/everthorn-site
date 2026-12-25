import { describe, expect, it } from "vitest";

import { imageLinkProblem, uploadName } from "@/lib/images.ts";

/** What the storage asks of a name (`PresignIn`). */
const TAKEN = /^[\w\-. ]+\.[A-Za-z0-9]+$/;

describe("uploadName", () => {
    it.each([
        ["castle (1).png", "image/png", "castle-1.png"],
        ["Café à côté.JPG", "image/jpeg", "Cafe-a-cote.jpg"],
        ["Screenshot 2025-12-25 at 23.33.30.png", "image/png", "Screenshot-2025-12-25-at-23-33-30.png"],
        ["城.webp", "image/webp", "image.webp"],
        ["no ending", "image/gif", "no-ending.gif"],
        [".png", "image/png", "image.png"],
    ])("makes %s a name the storage takes", (name, type, wanted) => {
        expect(uploadName({ name, type })).toBe(wanted);
        expect(wanted).toMatch(TAKEN);
    });

    it("keeps long names short", () => {
        expect(uploadName({ name: `${"a".repeat(400)}.png`, type: "image/png" })).toHaveLength(104);
    });
});

describe("imageLinkProblem", () => {
    it("only takes secure links", () => {
        expect(imageLinkProblem("castle.png")).toMatch(/isn't a link/);
        expect(imageLinkProblem("http://example.com/a.png")).toMatch(/https/);
        expect(imageLinkProblem("https://example.com/a.png")).toBeNull();
    });
});
