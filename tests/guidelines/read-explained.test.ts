import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";

import { Blocks } from "@/components/features/guidelines/explained/markdown.tsx";
import { CHAPTERS } from "@/components/features/guidelines/config/chapters.ts";
import { readExplained } from "@/components/features/guidelines/lib/read-explained.ts";
import source from "../../docs/guidelines.md?raw";

vi.mock("@/components/features/guidelines/parts.tsx", () => ({
    TextLink: ({ to, hash, children }: { to: string; hash?: string; children: React.ReactNode }) => createElement("a", { href: hash ? `${to}#${hash}` : to }, children),
    CopyChip: ({ value }: { value: string }) => createElement("code", null, value),
}));

describe("readExplained", () => {
    it("splits the text in an intro, chapters and topics", () => {
        const { title, intro, chapters } = readExplained("# Title\n\nHello\n\n## One\n\nLead\n\n### What's it for?\n\nText\n\nMore\n\n## Two");
        expect(title).toBe("Title");
        expect(intro).toHaveLength(1);
        expect(chapters.map(({ id, blocks }) => [id, blocks.length])).toEqual([["one", 1], ["two", 0]]);
        expect(chapters[0].topics).toMatchObject([{ id: "what-s-it-for", title: "What's it for?" }]);
        expect(chapters[0].topics[0].blocks).toHaveLength(2);
    });
});

describe("docs/guidelines.md", () => {
    const { intro, chapters } = readExplained(source);
    const parts = [...chapters, ...chapters.flatMap(({ topics }) => topics)];

    it("names its chapters like the Guidelines page does", () => {
        const labels: string[] = CHAPTERS.map(({ label }) => label);
        expect(chapters.map(({ title }) => title).filter((title) => !labels.includes(title))).toEqual([]);
    });

    it("has a different link for every part", () => {
        const ids = parts.map(({ id }) => id);
        expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
    });

    it("uses nothing the page can't show", () => {
        const blocks = [intro, ...parts.map(({ blocks }) => blocks)].flat();
        const html = renderToStaticMarkup(createElement(Blocks, { tokens: blocks }));
        expect(html).toContain("<code>/project apply</code>");
        expect(html).toContain('href="/guidelines#borders"');
        expect(html).toContain("<ol");
        expect(html).not.toContain("&amp;#");
    });
});
