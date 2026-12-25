import { marked, type Token, type Tokens } from "marked";

interface ExplainedTopic {
    /** The topic's `#link`, made from its title. */
    id: string;
    title: string;
    blocks: Token[];
}

export interface ExplainedChapter extends ExplainedTopic {
    topics: ExplainedTopic[];
}

interface Explained {
    title: string;
    intro: Token[];
    chapters: ExplainedChapter[];
}

function toId(title: string): string {
    return title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}

/** Splits docs/guidelines.md in its chapters (##) and their topics (###). */
export function readExplained(markdown: string): Explained {
    const explained: Explained = { title: "", intro: [], chapters: [] };
    let blocks = explained.intro;

    for (const token of marked.lexer(markdown)) {
        if (token.type === "space") continue;
        if (token.type !== "heading") {
            blocks.push(token);
            continue;
        }
        const { depth, text } = token as Tokens.Heading;
        if (depth === 1) {
            explained.title = text;
            continue;
        }
        const topic = { id: toId(text), title: text, blocks: [] };
        if (depth === 2) explained.chapters.push({ ...topic, topics: [] });
        else explained.chapters.at(-1)?.topics.push(topic);
        blocks = topic.blocks;
    }
    return explained;
}
