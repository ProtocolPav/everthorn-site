import { KEYS, PathApi, type SlateEditor, type TElement } from "platejs";
import { createPlatePlugin } from "platejs/react";
import { ArrowsLeftRightIcon, CardsIcon, ChatCircleTextIcon, ClockCounterClockwiseIcon, IdentificationCardIcon, MapTrifoldIcon } from "@phosphor-icons/react";

import { insertBlock } from "@/components/editor/transforms.ts";
import { BeforeAfterBlock } from "@/components/features/wiki/blocks/before-after-block.tsx";
import { CharacterQuoteBlock } from "@/components/features/wiki/blocks/character-quote-block.tsx";
import { Fact, FactBoxBlock } from "@/components/features/wiki/blocks/fact-box-block.tsx";
import {
    breakRow,
    deleteInRow,
    FACT_BOX,
    focusLabel,
    newRow,
    normalizeRows,
    ROW_OF,
    tabInRow,
    TIMELINE,
} from "@/components/features/wiki/blocks/labelled-rows.ts";
import { MapBlock } from "@/components/features/wiki/blocks/map-block.tsx";
import { PageCardBlock } from "@/components/features/wiki/blocks/page-card-block.tsx";
import { TimelineBlock, TimelineEntry } from "@/components/features/wiki/blocks/timeline-block.tsx";
import type { SlashGroup } from "@/components/ui/slash-node.tsx";

const MAP = "wiki_map";
const PAGE_CARD = "page_card";
const BEFORE_AFTER = "before_after";
const CHARACTER_QUOTE = "character_quote";

const VOID = { isElement: true, isVoid: true };

/** The blocks only the wiki has, because they are about Everthorn. */
export const WikiBlocksKit = [
    createPlatePlugin({ key: MAP, node: VOID }).withComponent(MapBlock),
    createPlatePlugin({ key: PAGE_CARD, node: VOID }).withComponent(PageCardBlock),
    createPlatePlugin({ key: BEFORE_AFTER, node: VOID }).withComponent(BeforeAfterBlock),
    createPlatePlugin({
        key: CHARACTER_QUOTE,
        node: { isElement: true },
        rules: { break: { default: "exit", empty: "reset" }, delete: { start: "reset" } },
    }).withComponent(CharacterQuoteBlock),
    createPlatePlugin({ key: ROW_OF[FACT_BOX], node: { isElement: true } }).withComponent(Fact),
    createPlatePlugin({ key: ROW_OF[TIMELINE], node: { isElement: true } }).withComponent(TimelineEntry),
    createPlatePlugin({ key: TIMELINE, node: { isElement: true } }).withComponent(TimelineBlock),
    createPlatePlugin({
        key: FACT_BOX,
        node: { isElement: true },
        handlers: {
            onKeyDown: ({ editor, event }) => {
                if (event.key !== "Tab" || !tabInRow(editor, event.shiftKey)) return;
                event.preventDefault();
                return true;
            },
        },
    })
        .withComponent(FactBoxBlock)
        // For both blocks that are made of rows
        .overrideEditor(({ editor, tf: { insertBreak, deleteBackward, normalizeNode } }) => ({
            transforms: {
                insertBreak() {
                    if (!breakRow(editor)) insertBreak();
                },
                deleteBackward(unit) {
                    if (!deleteInRow(editor)) deleteBackward(unit);
                },
                normalizeNode(entry, options) {
                    if (!normalizeRows(editor, entry)) normalizeNode(entry, options);
                },
            },
        })),
];

/** Where the "/" menu stays closed, because no other block fits in there. */
export const WITHOUT_MENU = [...Object.values(ROW_OF), CHARACTER_QUOTE];

const FIRST_LABELS: Record<string, string[]> = { [FACT_BOX]: ["Role", "Home", "Allies"], [TIMELINE]: ["", ""] };

/** Starts a fact box or timeline with a few lines, so it's clear how it works. */
function insertRows(editor: SlateEditor, type: string) {
    const current = editor.api.block({ highest: true });
    if (!current) return;
    const [block, path] = current;
    const rows = FIRST_LABELS[type].map((label) => newRow(type, label));
    // An empty line makes room for it
    const isReplaced = block.type === KEYS.p && editor.api.isEmpty(path);
    const at = isReplaced ? path : PathApi.next(path);
    editor.tf.withoutNormalizing(() => {
        if (isReplaced) editor.tf.removeNodes({ at: path });
        editor.tf.insertNodes({ type, children: rows } as TElement, { at });
        editor.tf.select(editor.api.start([...at, 0])!);
    });
    if (!rows[0].label) focusLabel(editor, [...at, 0]);
}

/** Those blocks in the "/" menu. */
export const WIKI_BLOCKS: SlashGroup = {
    group: "Everthorn",
    items: [
        { icon: <IdentificationCardIcon />, label: "Fact box", value: FACT_BOX, keywords: ["infobox", "facts", "character", "place", "picture"] },
        { icon: <ClockCounterClockwiseIcon />, label: "Timeline", value: TIMELINE, keywords: ["history", "dates", "events"] },
        { icon: <ChatCircleTextIcon />, label: "Character quote", value: CHARACTER_QUOTE, keywords: ["said", "player", "head", "lore"] },
        { icon: <MapTrifoldIcon />, label: "Map", value: MAP, keywords: ["world", "coordinates", "place", "location"] },
        { icon: <CardsIcon />, label: "Page card", value: PAGE_CARD, keywords: ["wiki", "link", "project", "article"] },
        { icon: <ArrowsLeftRightIcon />, label: "Before and after", value: BEFORE_AFTER, keywords: ["compare", "slider", "pictures", "progress"] },
    ].map((item) => ({
        ...item,
        // The first date takes the focus
        focusEditor: item.value !== TIMELINE,
        onSelect: (editor, value) => (value in ROW_OF ? insertRows(editor, value) : insertBlock(editor, value, { upsert: true })),
    })),
};
