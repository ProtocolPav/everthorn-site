import { describe, expect, it } from "vitest";

import { motionLook, planTransition, travelled, type ClusterMotion } from "@/components/features/map/lib/cluster-motion";

const cluster = (members: string, x = 0, z = 0) => ({ members: [...members], at: [x, z] });

describe("planTransition", () => {
    it("leaves what didn't change alone", () => {
        const { moves, leftovers } = planTransition([cluster("a"), cluster("bc", 5)], [cluster("a"), cluster("bc", 5)]);
        expect(moves).toEqual([undefined, undefined]);
        expect(leftovers).toEqual([]);
    });

    it("lets pins burst out of a group while its block fades", () => {
        const { moves, leftovers } = planTransition([cluster("ab", 5)], [cluster("a", 0), cluster("b", 10)]);
        expect(moves.map((move) => move?.motion)).toEqual(["burst", "burst"]);
        expect(moves[0]?.from).toEqual([5, 0]);
        expect(leftovers.map(({ motion }) => motion)).toEqual(["fade"]);
    });

    it("keeps the block of a group that only loses or gains a pin", () => {
        const lost = planTransition([cluster("abcd")], [cluster("abc", 1), cluster("d", 9)]);
        expect(lost.moves.map((move) => move?.motion)).toEqual(["continue", "burst"]);
        expect(lost.leftovers).toEqual([]);
        const gained = planTransition([cluster("abc", 1), cluster("d", 9)], [cluster("abcd")]);
        expect(gained.moves.map((move) => move?.motion)).toEqual(["continue"]);
        expect(gained.leftovers).toMatchObject([{ motion: "absorb", members: ["d"], from: [9, 0], to: [0, 0] }]);
    });

    it("forms a new group from pins that come together, also with ones that are new on the map", () => {
        const merged = planTransition([cluster("a", 0), cluster("b", 10)], [cluster("ab", 5)]);
        expect(merged.moves[0]?.motion).toBe("form");
        expect(merged.leftovers).toHaveLength(2);
        const joined = planTransition([cluster("a", 0)], [cluster("ax", 5)]);
        expect(joined.moves[0]?.motion).toBe("form");
        expect(joined.leftovers).toMatchObject([{ motion: "absorb", members: ["a"] }]);
    });

    it("has nothing to say about pins that are new, or gone altogether", () => {
        expect(planTransition([cluster("a")], [cluster("x")])).toEqual({ moves: [undefined], leftovers: [] });
    });

    it("never draws a pin twice as itself", () => {
        const { leftovers } = planTransition([cluster("abc", 0), cluster("de", 9)], [cluster("ab"), cluster("cde", 8)]);
        const absorbed = leftovers.filter(({ motion }) => motion === "absorb").flatMap(({ members }) => members);
        expect(new Set(absorbed).size).toBe(absorbed.length);
    });
});

describe("motionLook", () => {
    it("ends exactly where the resting map takes over", () => {
        for (const motion of ["glide", "continue", "burst", "form"] as ClusterMotion[]) {
            expect(motionLook(motion, 1).scale).toBeCloseTo(1);
            expect(motionLook(motion, 1).opacity).toBe(1);
            expect(travelled(motion, 1)).toBe(1);
        }
        for (const motion of ["absorb", "fade"] as ClusterMotion[]) expect(motionLook(motion, 1).opacity).toBe(0);
    });
});
