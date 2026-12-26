import { createSlateEditor, createSlatePlugin, type Value } from "platejs";
import { describe, expect, it } from "vitest";

import { breakRow, deleteInRow, FACT_BOX, normalizeRows, ROW_OF, TIMELINE } from "@/components/features/wiki/blocks/labelled-rows.ts";

const plugins = [FACT_BOX, TIMELINE, ...Object.values(ROW_OF)].map((key) => createSlatePlugin({ key, node: { isElement: true } }));
const rules = createSlatePlugin({ key: "rules" }).overrideEditor(({ editor, tf: { insertBreak, deleteBackward, normalizeNode } }) => ({
    transforms: {
        insertBreak: () => void (breakRow(editor) || insertBreak()),
        deleteBackward: (unit) => void (deleteInRow(editor) || deleteBackward(unit)),
        normalizeNode: (entry, options) => void (normalizeRows(editor, entry) || normalizeNode(entry, options)),
    },
}));

const fact = (label: string, text: string) => ({ type: "fact", label, children: [{ text }] });
const p = (text: string) => ({ type: "p", children: [{ text }] });
const open = (value: Value) => createSlateEditor({ plugins: [...plugins, rules], value, nodeId: false });
/** "type label: text" for every line, a block's own lines indented. */
const lines = (editor: ReturnType<typeof open>) =>
    (editor.children as any[]).flatMap((node) =>
        node.type in ROW_OF ? [node.type, ...node.children.map((row: any) => `  ${row.type} ${row.label}: ${row.children[0].text}`)] : [`${node.type}: ${node.children[0].text}`],
    );

describe("the lines of a fact box", () => {
    it("go on with a new one on Enter, without the label", () => {
        const editor = open([{ type: FACT_BOX, children: [fact("Home", "Walford Village")] }]);
        editor.tf.select({ path: [0, 0, 0], offset: 7 });
        editor.tf.insertBreak();
        expect(lines(editor)).toEqual(["fact_box", "  fact Home: Walford", "  fact :  Village"]);
    });

    it("end on Enter in an empty one", () => {
        const editor = open([{ type: FACT_BOX, children: [fact("Home", "Here"), fact("", "")] }, p("Next")]);
        editor.tf.select(editor.api.end([0, 1])!);
        editor.tf.insertBreak();
        expect(lines(editor)).toEqual(["fact_box", "  fact Home: Here", "p: ", "p: Next"]);
        expect(editor.selection?.anchor.path[0]).toBe(1);
    });

    it("go away with Backspace when they're empty, the last one with the block", () => {
        const editor = open([{ type: FACT_BOX, children: [fact("Home", "Here"), fact("Role", "")] }]);
        editor.tf.select(editor.api.end([0, 1])!);
        editor.tf.deleteBackward("character");
        expect(lines(editor)).toEqual(["fact_box", "  fact Home: Here"]);

        const last = open([{ type: FACT_BOX, children: [fact("", "")] }]);
        last.tf.select(last.api.end([0, 0])!);
        last.tf.deleteBackward("character");
        expect(lines(last)).toEqual(["p: "]);
    });

    it("don't get pulled into the text above", () => {
        const editor = open([p("Above"), { type: FACT_BOX, children: [fact("Home", "Here")] }]);
        editor.tf.select(editor.api.start([1, 0])!);
        editor.tf.deleteBackward("character");
        expect(lines(editor)).toEqual(["p: Above", "fact_box", "  fact Home: Here"]);
    });

    it("take in whatever ends up between them, and become text outside", () => {
        const editor = open([{ type: TIMELINE, children: [p("Pasted")] }, fact("Home", "Loose")]);
        editor.tf.normalize({ force: true });
        expect(lines(editor)).toEqual(["timeline", "  timeline_entry undefined: Pasted", "p: Loose"]);
        expect(editor.children[1]).not.toHaveProperty("label");
    });
});
