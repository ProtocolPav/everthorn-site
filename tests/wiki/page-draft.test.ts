import { describe, expect, it } from "vitest";

import { coverLinkProblem } from "@/components/features/wiki/lib/cover-image.ts";
import { hasContent } from "@/components/features/wiki/lib/page-content.ts";
import { checkPage, draftFields, isSameDraft, newDraft, oneLine } from "@/components/features/wiki/lib/page-draft.ts";

const todos = (page: Partial<Parameters<typeof checkPage>[0]>) =>
    checkPage({ draft: newDraft(), hasText: false, isCoverBroken: false, ...page })
        .filter(({ state }) => state === "todo")
        .map(({ id }) => id);

describe("checkPage", () => {
    it("asks for a title and text before publishing", () => {
        expect(todos({ slug: "empty" })).toEqual(["title", "text"]);
    });

    it("stops on a link that is taken, and only for a new page", () => {
        const draft = { ...newDraft("keep"), title: "Keep" };
        expect(todos({ draft, hasText: true, slug: "taken" })).toEqual(["link"]);
        expect(todos({ draft, hasText: true })).toEqual([]);
    });

    it("only mentions a missing summary or cover", () => {
        expect(todos({ draft: { ...newDraft("keep"), title: "Keep" }, hasText: true, slug: "free", isCoverBroken: true })).toEqual([]);
    });
});

describe("drafts", () => {
    it("are the same when a change is taken back", () => {
        const draft = { ...newDraft(), tags: ["castle"] };
        expect(isSameDraft(draft, { ...draft, tags: ["castle"] })).toBe(true);
        expect(isSameDraft(draft, { ...draft, tags: ["castle", "spawn"] })).toBe(false);
    });

    it("have a one-line summary, as readers see it", () => {
        expect(oneLine("A village underwater. \n\nWith a lagoon")).toBe("A village underwater. With a lagoon");
    });

    it("are sent without stray spaces, and without an empty summary", () => {
        expect(draftFields({ ...newDraft(), title: " Keep ", summary: "  " })).toMatchObject({ title: "Keep", summary: null });
    });
});

describe("hasContent", () => {
    it("doesn't count empty lines", () => {
        expect(hasContent([{ type: "p", children: [{ text: "" }] }, { type: "p", children: [{ text: "  " }] }])).toBe(false);
    });

    it("counts text deep inside columns, and a picture on its own", () => {
        expect(hasContent([{ type: "column_group", children: [{ type: "column", children: [{ type: "p", children: [{ text: "Hi" }] }] }] }])).toBe(true);
        expect(hasContent([{ type: "img", url: "x", children: [{ text: "" }] }])).toBe(true);
    });
});

describe("coverLinkProblem", () => {
    it("wants a secure link", () => {
        expect(coverLinkProblem("castle.png")).toMatch(/https/);
        expect(coverLinkProblem("http://example.com/castle.png")).toMatch(/https/);
        expect(coverLinkProblem("https://example.com/castle.png")).toBeNull();
    });
});
