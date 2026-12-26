import { describe, expect, it } from "vitest";

import { abovePictures, placeAt, placesOf, sideOf } from "@/components/editor/beside-text.ts";

const p = { type: "p" };
const picture = (float?: "left" | "right") => ({ type: "img", float });
const factBox = (float?: "left" | "right") => ({ type: "fact_box", float });

describe("sideOf", () => {
    it("tells which side of the text a block is on", () => {
        expect([p, picture(), picture("left"), factBox(), factBox("left")].map(sideOf)).toEqual([undefined, undefined, "left", "right", "left"]);
    });
});

describe("placesOf", () => {
    it("lets only pictures and fact boxes go to a side", () => {
        expect([p, picture(), factBox()].map(placesOf)).toEqual([null, "any", "sides"]);
    });
});

describe("placeAt", () => {
    it("puts a picture where its middle is", () => {
        expect([0.1, 0.5, 0.9].map((middle) => placeAt(picture("left"), middle))).toEqual(["left", "middle", "right"]);
    });

    it("keeps the width of a picture that has the page to itself", () => {
        expect(placeAt(picture(), 0.5)).toBeNull();
        expect(placeAt(picture(), 0.9)).toBe("right");
    });

    it("has no middle for a fact box, and no sides for text", () => {
        expect([0.45, 0.55].map((middle) => placeAt(factBox(), middle))).toEqual(["left", "right"]);
        expect(placeAt(p, 0.1)).toBeNull();
    });
});

describe("abovePictures", () => {
    it("goes past every picture beside the text", () => {
        const blocks = [p, picture("left"), factBox(), p, picture(), p];
        expect(abovePictures(blocks, 3)).toBe(1);
        expect(abovePictures(blocks, 5)).toBe(5);
        expect(abovePictures(blocks, 0)).toBe(0);
    });
});
