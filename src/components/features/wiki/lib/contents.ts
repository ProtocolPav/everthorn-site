/** A heading in a page's text. */
export interface ContentsItem {
    text: string;
    /** How many bigger headings it is under. */
    depth: number;
    /** Which heading of the text it is, counting empty ones, to find it on the page. */
    index: number;
}

interface TextNode {
    type?: string;
    text?: string;
    indent?: number;
    listStyleType?: string;
    children?: TextNode[];
}

const LEVELS = ["h1", "h2", "h3"];

/** Finds the same headings on the page as `pageContents` does in its text, in the same order. */
export const HEADINGS_ON_PAGE = LEVELS.map((level) => `[data-slot="wiki-plate"] [data-slate-editor] ${level}`).join(", ");

function textOf(node: TextNode): string {
    return node.text ?? (node.children ?? []).map(textOf).join("");
}

function walk(nodes: TextNode[], visit: (node: TextNode) => void): void {
    for (const node of nodes) {
        visit(node);
        if (node.children) walk(node.children, visit);
    }
}

/** The blocks that fold away under a toggle: the ones after it that are further in, as in Plate's toggle. */
function foldedBlocks(blocks: TextNode[]): Set<TextNode> {
    const folded = new Set<TextNode>();
    let toggles: number[] = [];
    for (const block of blocks) {
        const indent = block.indent ?? 0;
        const depth = block.listStyleType && indent ? indent - 1 : indent;
        toggles = toggles.filter((toggle) => toggle < depth);
        if (toggles.length > 0) folded.add(block);
        if (block.type === "toggle") toggles.push(indent);
    }
    return folded;
}

/**
 * The headings of a page's text, for the list of contents beside it. Without
 * the ones in toggles, because there's nothing to go to while those are folded.
 */
export function pageContents(value: unknown): ContentsItem[] {
    if (!Array.isArray(value)) return [];
    const headings: { text: string; level: string; index: number }[] = [];
    let index = 0;
    const folded = foldedBlocks(value as TextNode[]);
    walk(value as TextNode[], (node) => {
        if (!node.type || !LEVELS.includes(node.type)) return;
        const text = textOf(node).trim();
        if (text && !folded.has(node)) headings.push({ text, level: node.type, index });
        index++;
    });
    // By the bigger headings each one is under, because writers start with any size and skip some.
    const above: string[] = [];
    return headings.map(({ text, level, index }) => {
        while (above.length > 0 && above[above.length - 1] >= level) above.pop();
        above.push(level);
        return { text, depth: above.length - 1, index };
    });
}

/** Whether the writer put a table of contents in the text themselves. */
export function hasOwnContents(value: unknown): boolean {
    let found = false;
    if (Array.isArray(value)) walk(value as TextNode[], (node) => (found ||= node.type === "toc"));
    return found;
}
