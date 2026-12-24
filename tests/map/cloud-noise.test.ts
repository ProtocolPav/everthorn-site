import { describe, expect, it } from "vitest";

import { cloudNoise } from "@/components/features/map/lib/cloud-noise";

const SIDE = 128;
const noise = cloudNoise(SIDE, 1);

describe("cloud noise", () => {
    it("covers as much of the sky as asked for", () => {
        for (const cover of [0.27, 0.5]) {
            const covered = noise.filter((value) => value / 255 > 1 - cover).length / noise.length;
            expect(covered).toBeCloseTo(cover, 1);
        }
    });

    it("continues seamlessly on the other side", () => {
        const step = (a: number, b: number) =>
            Array.from({ length: SIDE }, (_, row) => Math.abs(noise[row * SIDE + a] - noise[row * SIDE + b])).reduce((sum, value) => sum + value) / SIDE;
        const inside = Array.from({ length: SIDE - 1 }, (_, column) => step(column, column + 1));
        expect(step(SIDE - 1, 0)).toBeLessThanOrEqual(Math.max(...inside) * 1.1);
    });

    it("has other clouds for another seed", () => {
        expect(cloudNoise(SIDE, 2)).not.toEqual(noise);
    });
});
