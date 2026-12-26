import type { TElement, Value } from "platejs";

import { FACT_BOX, newRow, TIMELINE } from "@/components/features/wiki/blocks/labelled-rows.ts";

export type StarterId = "character" | "place" | "guide" | "project";

/** A layout to start a page with: headings, and questions that only the writer sees until they are answered. */
export interface Starter {
    id: StarterId;
    label: string;
    /** The wiki section such a page belongs in. */
    category: string;
    content: () => Value;
}

const text = (value = "") => [{ text: value }];
const heading = (title: string): TElement => ({ type: "h2", children: text(title) });
const question = (hint: string, list?: "disc" | "decimal"): TElement => ({
    type: "p",
    hint,
    ...(list && { indent: 1, listStyleType: list }),
    children: text(),
});
const facts = (...labels: string[]): TElement => ({ type: FACT_BOX, children: labels.map((label) => newRow(FACT_BOX, label)) });
const timeline = (): TElement => ({ type: TIMELINE, children: [newRow(TIMELINE), newRow(TIMELINE)] });
/** A block that shows its own way to fill it in. */
const block = (type: string): TElement => ({ type, children: text() });

const PROJECT: Starter = {
    id: "project",
    label: "Project",
    category: "projects",
    content: () => [
        question("What is it, and what gave you the idea?"),
        heading("The build"),
        question("What should people look at when they visit?"),
        block("gallery"),
        heading("History"),
        timeline(),
    ],
};

const STARTERS: Starter[] = [
    {
        id: "character",
        label: "Character",
        category: "characters",
        content: () => [
            facts("Role", "Home", "Allies"),
            question("Who are they, and what are they known for?"),
            block("character_quote"),
            heading("Story"),
            question("Where do they come from, and what happened to them?"),
            heading("Personality"),
            question("What are they like when you meet them?"),
        ],
    },
    {
        id: "place",
        label: "Place",
        category: "locations",
        content: () => [
            facts("Founded", "Built by", "Known for"),
            question("What is this place, and why would you visit it?"),
            heading("Where it is"),
            block("wiki_map"),
            heading("History"),
            timeline(),
            heading("Things to see"),
            question("What shouldn't people miss?"),
            block("gallery"),
        ],
    },
    {
        id: "guide",
        label: "Guide",
        category: "guides",
        content: () => [
            question("What can people do after reading this?"),
            heading("What you need"),
            question("Something to bring", "disc"),
            heading("Steps"),
            question("What to do first", "decimal"),
            heading("Good to know"),
            question("What often goes wrong, and how do you fix it?"),
        ],
    },
];

/** A project's page is about that project, so it only gets the layout for one. */
export function startersFor(isProject: boolean): Starter[] {
    return isProject ? [PROJECT] : STARTERS;
}
