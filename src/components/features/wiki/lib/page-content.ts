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

/** Blocks that show something without any text in them. */
const SHOWS_WITHOUT_TEXT = new Set(["img", "video", "audio", "file", "media_embed", "gallery", "wiki_map", "page_card", "table", "date", "code_drawing"]);

interface ContentNode {
    type?: string;
    text?: string;
    children?: ContentNode[];
}

/** Whether there is anything to read or look at. Empty lines, columns and lists don't count. */
export function hasContent(value: unknown): boolean {
    if (!Array.isArray(value)) return false;
    return (value as ContentNode[]).some(
        (node) => !!node.text?.trim() || SHOWS_WITHOUT_TEXT.has(node.type ?? "") || hasContent(node.children),
    );
}
