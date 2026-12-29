import type { PageOut } from "@/api/nexuscore/model";
import type { PageDraft } from "@/components/features/wiki/schemas/page-draft.ts";

export function newDraft(slug = ""): PageDraft {
    return { title: "", summary: "", category: "lore", tags: [], cover_image: null, locked: false, slug };
}

/** Titles and summaries are one line, however they were typed or pasted. Readers never see their line breaks. */
export function oneLine(text: string): string {
    return text.replace(/\s*\n\s*/g, " ");
}

export function draftOf(page: PageOut): PageDraft {
    return {
        title: page.title,
        summary: oneLine(page.summary ?? ""),
        category: page.category,
        tags: [...page.tags],
        cover_image: page.cover_image,
        locked: page.locked,
        slug: page.slug,
    };
}

export function isSameDraft(a: PageDraft, b: PageDraft): boolean {
    return (Object.keys(a) as (keyof PageDraft)[]).every((key) => JSON.stringify(a[key]) === JSON.stringify(b[key]));
}

/** The draft in the shape the API takes. */
export function draftFields(draft: PageDraft) {
    return {
        title: draft.title.trim(),
        summary: draft.summary.trim() || null,
        category: draft.category,
        tags: draft.tags,
        cover_image: draft.cover_image,
        locked: draft.locked,
    };
}

export type SlugState = "empty" | "checking" | "free" | "taken" | "unknown";

export interface PageCheck {
    id: "title" | "link" | "text" | "headings" | "cover" | "summary";
    /** "todo" has to be done before publishing; a "tip" doesn't. */
    state: "done" | "todo" | "tip";
    text: string;
}

interface CheckedPage {
    draft: PageDraft;
    hasText: boolean;
    /** Headings with nothing under them. */
    bareHeadings?: string[];
    /** Only for a new page: an existing one keeps its link. */
    slug?: SlugState;
    isCoverBroken: boolean;
}

const LINK_CHECKS: Record<SlugState, Omit<PageCheck, "id">> = {
    empty: { state: "todo", text: "The page needs a link" },
    checking: { state: "tip", text: "Checking if the link is free" },
    free: { state: "done", text: "The link is free" },
    taken: { state: "todo", text: "Another page already has this link" },
    unknown: { state: "tip", text: "Couldn't check if the link is free" },
};

/** What the Publish panel goes over with the writer. */
export function checkPage({ draft, hasText, bareHeadings = [], slug, isCoverBroken }: CheckedPage): PageCheck[] {
    const checks: PageCheck[] = [
        draft.title.trim()
            ? { id: "title", state: "done", text: "It has a title" }
            : { id: "title", state: "todo", text: "Give the page a title" },
    ];
    if (slug && draft.title.trim()) checks.push({ id: "link", ...LINK_CHECKS[slug] });
    checks.push(
        hasText
            ? { id: "text", state: "done", text: "There's something to read" }
            : { id: "text", state: "todo", text: "The page has no text yet" },
    );
    if (hasText && bareHeadings.length > 0) {
        const which = bareHeadings.length === 1 ? `There's nothing under “${bareHeadings[0]}” yet` : `${bareHeadings.length} headings have nothing under them yet`;
        checks.push({ id: "headings", state: "tip", text: which });
    }
    checks.push(
        draft.summary.trim()
            ? { id: "summary", state: "done", text: "It has a summary" }
            : { id: "summary", state: "tip", text: "No summary yet. It shows under the title on cards" },
    );
    if (isCoverBroken) checks.push({ id: "cover", state: "tip", text: "The cover doesn't load. Try another image" });
    else if (draft.cover_image) checks.push({ id: "cover", state: "done", text: "The cover loads" });
    else checks.push({ id: "cover", state: "tip", text: "No cover, so the page gets a painted one" });
    return checks;
}
