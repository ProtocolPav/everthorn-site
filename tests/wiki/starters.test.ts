import { describe, expect, it } from "vitest";

import { bareHeadings, emptyContent, hasContent, hasStory, isBlank } from "@/components/features/wiki/lib/page-content.ts";
import { checkPage, newDraft } from "@/components/features/wiki/lib/page-draft.ts";
import { startersFor } from "@/components/features/wiki/lib/starters.ts";

const p = (text: string) => ({ type: "p", children: [{ text }] });
const h = (level: number, text: string) => ({ type: `h${level}`, children: [{ text }] });
const all = [...startersFor(false), ...startersFor(true)];

describe("the layouts a page can start with", () => {
    it.each(all.map((starter) => [starter.label, starter] as const))("%s can't be published before anything is filled in", (_, starter) => {
        expect(hasStory(starter.content())).toBe(false);
        expect(isBlank(starter.content())).toBe(false);
    });

    it("are new every time, so two pages never share one", () => {
        expect(all[0].content()[0]).not.toBe(all[0].content()[0]);
    });

    it("are only offered on a page with nothing on it", () => {
        expect(isBlank(emptyContent())).toBe(true);
        expect(isBlank([p("a")])).toBe(false);
        expect(isBlank([p(""), p("")])).toBe(false);
        expect(isBlank([{ ...p(""), listStyleType: "disc" }])).toBe(false);
    });
});

describe("headings with nothing under them", () => {
    it("are found, also at the end of the page", () => {
        expect(bareHeadings([h(2, "Story"), p("Once"), h(2, "Home"), p(" "), h(2, "Friends")])).toEqual(["Home", "Friends"]);
    });

    it("are fine when a smaller heading below them has text", () => {
        expect(bareHeadings([h(2, "Story"), h(3, "Youth"), p("Once"), h(3, "Age")])).toEqual(["Age"]);
    });

    it("are only a tip before publishing", () => {
        const check = (headings: string[]) =>
            checkPage({ draft: newDraft(), hasText: true, bareHeadings: headings, isCoverBroken: false }).find(({ id }) => id === "headings");
        expect(check([])).toBeUndefined();
        expect(check(["Home"])).toMatchObject({ state: "tip", text: "There's nothing under “Home” yet" });
        expect(check(["Home", "Story"])?.text).toBe("2 headings have nothing under them yet");
    });
});

describe("blocks that still have to be filled in", () => {
    it("are nothing to read yet", () => {
        const block = (type: string, fields = {}) => [{ type, ...fields, children: [{ text: "" }] }];
        expect(hasContent(block("gallery", { pictures: [] }))).toBe(false);
        expect(hasContent(block("gallery", { pictures: [{ url: "x" }] }))).toBe(true);
        expect(hasContent(block("wiki_map"))).toBe(false);
        expect(hasContent(block("before_after", { before: "x" }))).toBe(false);
        expect(hasContent(block("before_after", { before: "x", after: "y" }))).toBe(true);
        expect(hasContent(block("fact_box", { picture: "x" }))).toBe(true);
        expect(hasContent(block("fact_box", { name: "Walford Village" }))).toBe(true);
    });
});
