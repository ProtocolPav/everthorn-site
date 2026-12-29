import { describe, expect, it } from "vitest";

import { hasOwnContents, pageContents } from "@/components/features/wiki/lib/contents.ts";

const node = (type: string, text: string) => ({ type, children: [{ text }] });

describe("pageContents", () => {
    it("lists the headings, with smaller ones under the bigger one they follow", () => {
        const text = [node("h2", "Items"), node("p", "Some"), node("h3", "Rare prizes"), node("h2", "Small changes")];
        expect(pageContents(text)).toEqual([
            { text: "Items", depth: 0, index: 0 },
            { text: "Rare prizes", depth: 1, index: 1 },
            { text: "Small changes", depth: 0, index: 2 },
        ]);
    });

    it("skips empty headings but still counts them, and leaves no gap between levels", () => {
        const text = [node("h2", "  "), node("h1", "Features"), node("h3", "Nugs")];
        expect(pageContents(text)).toEqual([
            { text: "Features", depth: 0, index: 1 },
            { text: "Nugs", depth: 1, index: 2 },
        ]);
    });

    it("doesn't indent small headings that come before the first big one", () => {
        const text = [node("h2", "History"), node("h1", "The editor"), node("h3", "Markdown")];
        expect(pageContents(text).map(({ depth }) => depth)).toEqual([0, 0, 1]);
    });

    it("finds headings in columns and joins text in several styles", () => {
        const heading = { type: "h1", children: [{ text: "The " }, { text: "Altar", bold: true }] };
        expect(pageContents([{ type: "column_group", children: [{ type: "column", children: [heading] }] }])).toEqual([{ text: "The Altar", depth: 0, index: 0 }]);
    });

    it("leaves out headings that fold away under a toggle, but counts them", () => {
        const text = [node("h2", "Rules"), node("toggle", "More"), { ...node("h2", "Hidden"), indent: 1 }, node("h2", "Shops")];
        expect(pageContents(text)).toEqual([
            { text: "Rules", depth: 0, index: 0 },
            { text: "Shops", depth: 0, index: 2 },
        ]);
    });

    it("has nothing to list without text", () => {
        expect(pageContents(undefined)).toEqual([]);
        expect(pageContents([node("p", "Only a paragraph")])).toEqual([]);
    });
});

describe("hasOwnContents", () => {
    it("sees a table of contents in the text", () => {
        expect(hasOwnContents([node("p", "Hi"), node("toc", "")])).toBe(true);
        expect(hasOwnContents([node("h1", "Hi")])).toBe(false);
        expect(hasOwnContents(undefined)).toBe(false);
    });
});
