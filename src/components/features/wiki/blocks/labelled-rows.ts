import { ElementApi, KEYS, NodeApi, PathApi, type NodeEntry, type Path, type SlateEditor, type TElement } from "platejs";

export const FACT_BOX = "fact_box";
export const TIMELINE = "timeline";

/** A line of a fact box or a timeline: a label or a date, and the text that goes with it. */
export interface RowElement extends TElement {
    label?: string;
}

/** The blocks that are made of such lines, with the type of their lines. */
export const ROW_OF: Record<string, string> = { [FACT_BOX]: "fact", [TIMELINE]: "timeline_entry" };
const ROW_TYPES = Object.values(ROW_OF);

export function newRow(blockType: string, label = ""): RowElement {
    return { type: ROW_OF[blockType], label, children: [{ text: "" }] };
}

const isRow = (node: unknown): node is RowElement => ElementApi.isElement(node) && ROW_TYPES.includes(node.type);

function rowAtCursor(editor: SlateEditor): NodeEntry<RowElement> | undefined {
    return editor.api.above<RowElement>({ match: isRow });
}

/** The line that takes the focus once it's on the page. */
let nextToFocus: Path | null = null;

/** Puts the writer in the label of a line, which comes before its text. */
export function focusLabel(editor: SlateEditor, path: Path) {
    const row = editor.api.node(path)?.[0];
    const field = row && (editor.api.toDOMNode(row) as HTMLElement | undefined)?.querySelector("textarea");
    if (field) field.focus();
    else nextToFocus = path;
}

/** Whether a line that just appeared was made to be filled in now. */
export function takesFocus(path: Path | undefined): boolean {
    if (!path || !nextToFocus || !PathApi.equals(path, nextToFocus)) return false;
    nextToFocus = null;
    return true;
}

export function addRow(editor: SlateEditor, blockPath: Path) {
    const block = editor.api.node<TElement>(blockPath)?.[0];
    if (!block) return;
    const at = [...blockPath, block.children.length];
    editor.tf.insertNodes(newRow(block.type), { at, select: true });
    focusLabel(editor, at);
}

/** Without its last line a block is gone too, and an empty line of text takes its place. */
export function removeRow(editor: SlateEditor, path: Path) {
    const blockPath = PathApi.parent(path);
    const block = editor.api.node<TElement>(blockPath)?.[0];
    if (!block) return;
    editor.tf.withoutNormalizing(() => {
        if (block.children.length > 1) {
            editor.tf.removeNodes({ at: path });
            const index = Math.max(0, path[path.length - 1] - 1);
            editor.tf.select(editor.api.end([...blockPath, index])!);
            return;
        }
        editor.tf.removeNodes({ at: blockPath });
        editor.tf.insertNodes(editor.api.create.block({ type: KEYS.p }), { at: blockPath, select: true });
    });
}

/** Enter on an empty line at the end: the writer is done with the block. */
function leaveBlock(editor: SlateEditor, path: Path) {
    const blockPath = PathApi.parent(path);
    if (editor.api.node<TElement>(blockPath)?.[0].children.length === 1) return removeRow(editor, path);
    editor.tf.withoutNormalizing(() => {
        editor.tf.removeNodes({ at: path });
        editor.tf.insertNodes(editor.api.create.block({ type: KEYS.p }), { at: PathApi.next(blockPath), select: true });
    });
}

/** Enter makes a new line, or leaves the block from an empty one. */
export function breakRow(editor: SlateEditor): boolean {
    const entry = rowAtCursor(editor);
    if (!entry) return false;
    const [row, path] = entry;
    if (editor.api.isExpanded()) editor.tf.deleteFragment();

    if (!NodeApi.string(row).trim() && !row.label?.trim()) {
        leaveBlock(editor, path);
        return true;
    }
    const next = PathApi.next(path);
    editor.tf.withoutNormalizing(() => {
        editor.tf.splitNodes({ match: isRow, always: true });
        editor.tf.setNodes<RowElement>({ label: "" }, { at: next });
        editor.tf.select(editor.api.start(next)!);
    });
    focusLabel(editor, next);
    return true;
}

/** Tab goes on to the next label, and Shift + Tab back to the line's own. */
export function tabInRow(editor: SlateEditor, isBack: boolean): boolean {
    const path = rowAtCursor(editor)?.[1];
    if (!path) return false;
    const to = isBack ? path : PathApi.next(path);
    if (editor.api.node(to)) focusLabel(editor, to);
    return true;
}

/** Backspace at the start takes an empty line away, and never pulls the first one out of its block. */
export function deleteInRow(editor: SlateEditor): boolean {
    const entry = rowAtCursor(editor);
    if (!entry || editor.api.isExpanded() || !editor.api.isAt({ start: true })) return false;
    const [row, path] = entry;
    if (!NodeApi.string(row)) {
        removeRow(editor, path);
        return true;
    }
    return path[path.length - 1] === 0;
}

/** Keeps a block made of only lines, and lines made of only text, whatever is pasted or dropped in. */
export function normalizeRows(editor: SlateEditor, [node, path]: NodeEntry): boolean {
    if (!ElementApi.isElement(node)) return false;

    const rowType = ROW_OF[node.type];
    if (rowType) {
        for (const [index, child] of node.children.entries()) {
            const at = [...path, index];
            if (!ElementApi.isElement(child)) {
                editor.tf.wrapNodes({ type: rowType, label: "", children: [] } as RowElement, { at });
                return true;
            }
            if (child.type !== rowType) {
                editor.tf.setNodes({ type: rowType }, { at });
                return true;
            }
        }
        return false;
    }

    if (!isRow(node)) return false;
    const block = path.length > 1 ? editor.api.node<TElement>(PathApi.parent(path))?.[0] : undefined;
    if (!block || ROW_OF[block.type] === undefined) {
        editor.tf.unsetNodes("label", { at: path });
        editor.tf.setNodes({ type: KEYS.p }, { at: path });
        return true;
    }
    for (const [index, child] of node.children.entries()) {
        if (ElementApi.isElement(child) && !editor.api.isInline(child)) {
            editor.tf.unwrapNodes({ at: [...path, index] });
            return true;
        }
    }
    return false;
}
