import { useCallback, useEffect, useRef, useState } from "react";
import type { Value } from "platejs";

import type { PageOut } from "@/api/nexuscore/model";
import { useWikiPlate } from "@/components/features/wiki/editor/wiki-plate.tsx";
import { forgetWriting, keepWriting, readKeptWriting, type KeptWriting } from "@/components/features/wiki/lib/kept-writing.ts";
import { bareHeadings, emptyContent, hasStory, isBlank, pageContent } from "@/components/features/wiki/lib/page-content.ts";
import { draftOf, isSameDraft, newDraft } from "@/components/features/wiki/lib/page-draft.ts";
import type { PageDraft } from "@/components/features/wiki/schemas/page-draft.ts";

const KEEP_AFTER = 500;

/** Kept writing that can go straight back: nobody has saved the page since, and it is for the page that was asked for. */
function fits(kept: KeptWriting, page: PageOut | null, wantedSlug: string): boolean {
    if (page) return kept.basedOn === page.updated_at;
    return !wantedSlug || kept.draft.slug === wantedSlug;
}

/**
 * Everything being written on a page: its text, and the draft with its title,
 * cover and so on. What isn't saved yet is kept in the browser and comes back
 * the next time the page is opened for writing.
 */
export function usePageWriting(page: PageOut | null, wantedSlug: string) {
    const slug = page?.slug ?? null;

    const [kept] = useState(() => readKeptWriting(slug));
    const [restored] = useState(() => (kept && fits(kept, page, wantedSlug) ? kept : null));

    // What the page looks like without the unsaved writing. Saving moves it along.
    const [saved, setSaved] = useState(() => ({
        draft: page ? draftOf(page) : newDraft(wantedSlug),
        updatedAt: page?.updated_at ?? null,
    }));
    const [savedContent] = useState(() => ({ current: page ? pageContent(page) : emptyContent() }));
    const savedText = useRef<string | null>(null);

    const [draft, setDraft] = useState<PageDraft>(restored?.draft ?? saved.draft);
    const [isTextChanged, setTextChanged] = useState(!!restored);
    const [notice, setNotice] = useState<"restored" | "outdated" | null>(kept ? (restored ? "restored" : "outdated") : null);
    const [keptAt, setKeptAt] = useState<number | null>(restored?.keptAt ?? null);
    const [canKeep, setCanKeep] = useState(true);
    /** Goes up with every change to the text, which Plate holds itself. */
    const [edits, setEdits] = useState(0);
    const isOver = useRef(false);

    const editor = useWikiPlate(restored?.content ?? savedContent.current);
    const content = () => (editor?.children ?? savedContent.current) as Value;

    // Plate adds ids to headings when it opens a page, which is no change by the writer.
    useEffect(() => {
        if (!restored) savedText.current = JSON.stringify(editor?.children);
    }, [editor, restored]);

    const isDirty = isTextChanged || !isSameDraft(draft, saved.draft);

    const keepNow = () => {
        if (isOver.current || !isDirty) return;
        const now = Date.now();
        const isKept = keepWriting(slug, { draft, content: content(), basedOn: saved.updatedAt, keptAt: now });
        setCanKeep(isKept);
        if (isKept) setKeptAt(now);
    };
    const keepNowRef = useRef(keepNow);
    keepNowRef.current = keepNow;

    useEffect(() => {
        const timer = setTimeout(() => {
            if (JSON.stringify(editor?.children) === savedText.current) setTextChanged(false);
            keepNowRef.current();
        }, KEEP_AFTER);
        return () => clearTimeout(timer);
    }, [draft, edits, editor]);

    // Nothing to keep any more: typed and taken back. An offer that is still open stays.
    useEffect(() => {
        if (!isDirty && notice !== "outdated") {
            forgetWriting(slug);
            setKeptAt(null);
        }
    }, [isDirty, notice, slug]);

    // The last half second counts too when the tab closes or the writer goes elsewhere.
    useEffect(() => {
        const keep = () => keepNowRef.current();
        window.addEventListener("pagehide", keep);
        return () => {
            window.removeEventListener("pagehide", keep);
            keep();
        };
    }, []);

    const change = useCallback((patch: Partial<PageDraft>) => setDraft((before) => ({ ...before, ...patch })), []);

    const onTextChange = useCallback(() => {
        setTextChanged(true);
        setEdits((count) => count + 1);
    }, []);

    const setContent = (value: Value) => editor?.tf.setValue(structuredClone(value));

    /** Fills a blank page with a layout. Undo takes it away again. */
    const startWith = (value: Value) => {
        editor?.tf.withoutNormalizing(() => {
            const count = editor.children.length;
            editor.tf.insertNodes(value, { at: [0] });
            for (let index = 0; index < count; index++) editor.tf.removeNodes({ at: [value.length] });
        });
        // At the first question
        const first = value.findIndex(({ hint }) => !!hint);
        editor?.tf.select(editor.api.start([Math.max(first, 0)])!);
    };

    /** Back to the page as it was last saved. */
    const startOver = () => {
        setContent(savedContent.current);
        savedText.current = JSON.stringify(editor?.children);
        setDraft(saved.draft);
        setTextChanged(false);
        setNotice(null);
    };

    /** Puts writing back that was kept before someone else saved the page. */
    const bringBack = () => {
        if (!kept) return;
        setContent(kept.content);
        setDraft({ ...kept.draft, slug: page ? page.slug : kept.draft.slug });
        setTextChanged(true);
        setNotice(null);
    };

    /** After a save: what was sent is now the page. Anything typed during the save is still unsaved. */
    const markSaved = (result: PageOut, sent: { draft: PageDraft; content: Value }) => {
        savedContent.current = sent.content;
        savedText.current = JSON.stringify(sent.content);
        setSaved({ draft: { ...sent.draft, slug: result.slug }, updatedAt: result.updated_at });
        setTextChanged(JSON.stringify(editor?.children) !== savedText.current);
        setNotice(null);
        forgetWriting(slug);
        setKeptAt(null);
    };

    /** Stops keeping the writing, for when the page is saved or the writing thrown away. */
    const finish = () => {
        isOver.current = true;
        forgetWriting(slug);
    };

    return {
        isNew: !page,
        editor,
        draft,
        change,
        onTextChange,
        content,
        hasText: hasStory(content()),
        bareHeadings: bareHeadings(content()),
        isBlank: isBlank(content()),
        startWith,
        isDirty,
        /** Someone else saved the page after this writing started from it. */
        isOvertaken: !!page && page.updated_at !== saved.updatedAt,
        /** When the unsaved writing was last put away safely in this browser. */
        keptAt,
        canKeep,
        notice,
        noticeTime: kept?.keptAt ?? null,
        dismissNotice: () => {
            if (notice === "outdated") forgetWriting(slug);
            setNotice(null);
        },
        startOver,
        bringBack,
        markSaved,
        finish,
    };
}

export type PageWriting = ReturnType<typeof usePageWriting>;
