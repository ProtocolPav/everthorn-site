import { describe, expect, it } from "vitest";

import { labelsUnder, labelsWithRoom, roomAt, stackPermanent, type LabelBox } from "@/components/features/map/lib/label-room";
import { fromLegacyZoom } from "@/components/features/map/lib/projections";

const label = (id: string, left: number, options: Partial<LabelBox> = {}): LabelBox => ({
    id, left, right: left + 50, top: 0, bottom: 20, priority: 1, shown: false, permanent: false, ...options,
});
const fitting = (...args: Parameters<typeof labelsWithRoom>) => [...labelsWithRoom(...args)].sort();

describe("labelsWithRoom", () => {
    it("shows every name when they are apart", () => {
        expect(fitting([label("a", 0), label("b", 100)], [])).toEqual(["a", "b"]);
    });

    it("gives the room to the more important name", () => {
        expect(fitting([label("farm", 0, { priority: 4 }), label("player", 30, { priority: 0 })], [])).toEqual(["player"]);
    });

    it("keeps a name that is already showing when another wants its room", () => {
        expect(fitting([label("new", 0), label("old", 30, { shown: true })], [])).toEqual(["old"]);
    });

    it("needs less room to stay than to appear", () => {
        const neighbour = label("a", 0, { priority: 0 });
        expect(fitting([neighbour, label("b", 53)], [])).toEqual(["a"]);
        expect(fitting([neighbour, label("b", 53, { shown: true })], [])).toEqual(["a", "b"]);
    });

    it("never covers another marker's icon, but may touch its own", () => {
        const icon = { left: 40, right: 60, top: 0, bottom: 20 };
        expect(fitting([label("a", 0)], [{ ...icon, id: "b" }])).toEqual([]);
        expect(fitting([label("a", 0)], [{ ...icon, id: "a" }])).toEqual(["a"]);
    });

    it("always shows permanent names, and others make room for them", () => {
        const player = (id: string, left: number) => label(id, left, { permanent: true });
        const icon = { id: "x", left: 0, right: 20, top: 0, bottom: 20 };
        expect(fitting([label("place", 10, { shown: true }), player("a", 0), player("b", 20)], [icon])).toEqual(["a", "b"]);
    });
});

describe("roomAt", () => {
    it("spreads names out from afar, and lets them all in up close", () => {
        const neighbours = [label("a", 0), label("b", 65)];
        const shownAt = (zoom: number) => fitting(neighbours, [], roomAt(fromLegacyZoom(zoom)));
        expect(shownAt(-2)).toEqual(["a"]);
        expect(shownAt(1)).toEqual(["a", "b"]);
    });

    it("always asks less of a name that is already showing", () => {
        for (const zoom of [-5, -1, -0.5, 0, 1, 6]) {
            const { appear, stay } = roomAt(fromLegacyZoom(zoom));
            expect(appear).toBeGreaterThan(stay);
        }
    });
});

describe("labelsUnder", () => {
    it("moves covered names aside, but never permanent ones", () => {
        const hovered = label("hovered", 0);
        const others = [label("covered", 30), label("apart", 100), label("player", 20, { permanent: true })];
        expect([...labelsUnder(hovered, [hovered, ...others])]).toEqual(["covered"]);
    });
});

describe("stackPermanent", () => {
    const player = (id: string, left: number, top = 0) => label(id, left, { top, bottom: top + 20, permanent: true });
    const positions = (labels: LabelBox[]) => stackPermanent(labels).map(({ id, left, top }) => [id, left, top]);

    it("leaves names alone when they don't touch, and never moves places", () => {
        expect(positions([player("a", 0), player("b", 100), label("place", 10)])).toEqual([
            ["a", 0, 0], ["b", 100, 0], ["place", 10, 0],
        ]);
    });

    it("lists touching names in a centred column below the lowest one, ordered by id", () => {
        expect(positions([player("b", 0), player("a", 20, 10)])).toEqual([["b", 10, 32], ["a", 10, 10]]);
    });

    it("takes in a name that the list grows into", () => {
        expect(positions([player("a", 0), player("b", 0), player("c", 0, 30)])).toEqual([
            ["a", 0, 30], ["b", 0, 52], ["c", 0, 74],
        ]);
    });
});
