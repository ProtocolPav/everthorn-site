import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { forgetWriting, keepWriting, readKeptWriting } from "@/components/features/wiki/lib/kept-writing.ts";
import { newDraft } from "@/components/features/wiki/lib/page-draft.ts";

const writing = {
    draft: { ...newDraft("keep"), title: "Keep" },
    content: [{ type: "p", children: [{ text: "Old stones" }] }],
    basedOn: null,
    keptAt: 1,
};

describe("kept writing", () => {
    let store: Map<string, string>;

    beforeEach(() => {
        store = new Map();
        vi.stubGlobal("localStorage", {
            getItem: (key: string) => store.get(key) ?? null,
            setItem: (key: string, value: string) => void store.set(key, value),
            removeItem: (key: string) => void store.delete(key),
        });
    });
    afterEach(() => vi.unstubAllGlobals());

    it("comes back for the page it was for, and no other", () => {
        expect(keepWriting("keep", writing)).toBe(true);
        expect(readKeptWriting("keep")).toEqual(writing);
        expect(readKeptWriting(null)).toBeNull();

        forgetWriting("keep");
        expect(readKeptWriting("keep")).toBeNull();
    });

    it("ignores what it can't read", () => {
        store.set("wiki-writing:new", "{broken");
        expect(readKeptWriting(null)).toBeNull();
        store.set("wiki-writing:new", JSON.stringify({ ...writing, content: [] }));
        expect(readKeptWriting(null)).toBeNull();
    });

    it("says so when the browser has no room", () => {
        vi.stubGlobal("localStorage", {
            setItem: () => {
                throw new Error("QuotaExceededError");
            },
        });
        expect(keepWriting(null, writing)).toBe(false);
    });
});
