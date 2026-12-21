import { describe, expect, it } from "vitest";

import { decodeTga } from "@/components/features/rollback/scripts/tga.ts";

function header(type: number, width: number, height: number, bits: number, descriptor: number): number[] {
    return [0, 0, type, 0, 0, 0, 0, 0, 0, 0, 0, 0, width, 0, height, 0, bits, descriptor];
}

describe("decodeTga", () => {
    it("flips bottom-up 24-bit images and swaps BGR to RGB", () => {
        // 1×2 image, bottom row first: blue pixel, then red pixel.
        const file = new Uint8Array([...header(2, 1, 2, 24, 0), 255, 0, 0, 0, 0, 255]);
        const image = decodeTga(file);
        expect(image.width).toBe(1);
        expect(image.height).toBe(2);
        expect([...image.data]).toEqual([255, 0, 0, 255, 0, 0, 255, 255]);
    });

    it("keeps alpha and top-down order for 32-bit images", () => {
        const file = new Uint8Array([...header(2, 2, 1, 32, 0x28), 0, 255, 0, 128, 10, 20, 30, 0]);
        expect([...decodeTga(file).data]).toEqual([0, 255, 0, 128, 30, 20, 10, 0]);
    });

    it("expands run-length packets", () => {
        // One run packet of 3 white pixels, then one raw packet of 1 black pixel.
        const file = new Uint8Array([
            ...header(10, 4, 1, 32, 0x28),
            0x82, 255, 255, 255, 255,
            0x00, 0, 0, 0, 255,
        ]);
        expect([...decodeTga(file).data]).toEqual([
            255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 0, 0, 0, 255,
        ]);
    });

    it("rejects colour-mapped images", () => {
        expect(() => decodeTga(new Uint8Array(header(1, 1, 1, 8, 0)))).toThrow(/unsupported image type/);
    });
});
