import { describe, expect, it } from "vitest";

import { picturePosition, positionProps, type WikiImageElement } from "@/components/editor/picture-position.ts";

const picture = (props: Partial<WikiImageElement> = {}): WikiImageElement => ({ type: "img", url: "a.png", children: [{ text: "" }], ...props });

describe("picturePosition", () => {
    it("tells where a picture is", () => {
        expect(picturePosition(picture())).toBe("full");
        expect(picturePosition(picture({ width: "100%" }))).toBe("full");
        expect(picturePosition(picture({ width: 434, align: "center" }))).toBe("middle");
        expect(picturePosition(picture({ width: 300, float: "right" }))).toBe("right");
    });

    it("doesn't put text around older pictures that are only aligned", () => {
        expect(picturePosition(picture({ width: 562, align: "right" }))).toBe("middle");
    });
});

describe("positionProps", () => {
    it("leaves room for the text beside a picture", () => {
        expect(positionProps(picture(), "left").set).toEqual({ float: "left", width: 300 });
        expect(positionProps(picture({ width: 562 }), "right").set).toEqual({ float: "right", width: 300 });
        expect(positionProps(picture({ width: 220 }), "right").set).toEqual({ float: "right", width: 220 });
    });

    it("takes the width away for the whole page", () => {
        expect(positionProps(picture({ width: 220, float: "left" }), "full")).toEqual({ set: {}, unset: ["float", "align", "width"] });
    });
});
