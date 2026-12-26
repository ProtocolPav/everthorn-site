import type { Value } from "platejs";

import type { PageOut } from "@/api/nexuscore/model";
import { DEFAULT_PLATE_VALUE, blockNoteToPlateValue } from "@/components/features/wiki/editor/transforms/blocknote-to-plate.ts";

const PLATE_TYPES = new Set(["p", "h1", "h2", "blockquote", "code_block", "img"]);

export function emptyContent(): Value {
    return structuredClone(DEFAULT_PLATE_VALUE) as Value;
}

/** A page's text for the editor. Pages from before Plate are converted. */
export function pageContent(page: PageOut): Value {
    const data = page.content?.data as unknown;
    if (!Array.isArray(data) || data.length === 0) return emptyContent();

    const isPlate = page.content.editor_type === "plate" || PLATE_TYPES.has((data[0] as { type?: string })?.type ?? "");
    return (isPlate ? data : blockNoteToPlateValue(data)) as Value;
}

interface ContentNode {
    type?: string;
    text?: string;
    children?: ContentNode[];
    [field: string]: unknown;
}

/** Blocks that show something without any text in them. */
const SHOWS_WITHOUT_TEXT = new Set(["img", "video", "audio", "file", "media_embed", "table", "date", "code_drawing"]);

/** Blocks that do so once the writer has filled them in. Until then readers don't see them. */
const SHOWS_WHEN_FILLED: Record<string, (node: ContentNode) => boolean> = {
    gallery: ({ pictures }) => Array.isArray(pictures) && pictures.length > 0,
    wiki_map: ({ view }) => !!view,
    page_card: ({ slug }) => !!slug,
    before_after: ({ before, after }) => !!before && !!after,
    fact_box: ({ picture, name }) => !!picture || !!name,
};

/** Whether there is anything to read or look at. Empty lines, columns and lists don't count. */
export function hasContent(value: unknown): boolean {
    if (!Array.isArray(value)) return false;
    return (value as ContentNode[]).some(
        (node) =>
            !!node.text?.trim() ||
            SHOWS_WITHOUT_TEXT.has(node.type ?? "") ||
            !!SHOWS_WHEN_FILLED[node.type ?? ""]?.(node) ||
            hasContent(node.children),
    );
}

const headingLevel = ({ type }: ContentNode) => Number(/^h([1-6])$/.exec(type ?? "")?.[1] ?? 0);

/** Whether a page is more than headings, which is what makes it worth publishing. */
export function hasStory(value: Value): boolean {
    return hasContent((value as ContentNode[]).filter((node) => !headingLevel(node)));
}

/** The headings with nothing to read under them, not even under a smaller heading. */
export function bareHeadings(value: Value): string[] {
    const nodes = value as ContentNode[];
    return nodes.flatMap((node, index) => {
        const level = headingLevel(node);
        const title = (node.children ?? []).map((child) => child.text ?? "").join("").trim();
        if (!level || !title) return [];
        const next = nodes.findIndex((other, at) => at > index && headingLevel(other) > 0 && headingLevel(other) <= level);
        return hasStory(nodes.slice(index + 1, next === -1 ? undefined : next) as Value) ? [] : [title];
    });
}

/** Whether nothing has been put on the page yet, not even an empty block. */
export function isBlank(value: Value): boolean {
    const [first, ...others] = value as ContentNode[];
    return !others.length && (!first || (first.type === "p" && !first.listStyleType && !first.hint && !!first.children?.every(({ text }) => text === "")));
}
