import { createPlatePlugin } from "platejs/react";
import { CardsIcon, MapTrifoldIcon } from "@phosphor-icons/react";

import { insertBlock } from "@/components/editor/transforms.ts";
import { MapBlock } from "@/components/features/wiki/blocks/map-block.tsx";
import { PageCardBlock } from "@/components/features/wiki/blocks/page-card-block.tsx";
import type { SlashGroup } from "@/components/ui/slash-node.tsx";

const MAP = "wiki_map";
const PAGE_CARD = "page_card";

/** The blocks only the wiki has, because they show things from Everthorn. */
export const WikiBlocksKit = [
    createPlatePlugin({ key: MAP, node: { isElement: true, isVoid: true } }).withComponent(MapBlock),
    createPlatePlugin({ key: PAGE_CARD, node: { isElement: true, isVoid: true } }).withComponent(PageCardBlock),
];

/** Those blocks in the "/" menu. */
export const WIKI_BLOCKS: SlashGroup = {
    group: "Everthorn",
    items: [
        { icon: <MapTrifoldIcon />, label: "Map", value: MAP, keywords: ["world", "coordinates", "place", "location"] },
        { icon: <CardsIcon />, label: "Page card", value: PAGE_CARD, keywords: ["wiki", "link", "project", "article"] },
    ].map((item) => ({ ...item, onSelect: (editor, value) => insertBlock(editor, value, { upsert: true }) })),
};
