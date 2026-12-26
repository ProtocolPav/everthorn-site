import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { CaretDownIcon, SlidersHorizontalIcon } from "@phosphor-icons/react";
import { useBlocker, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";

import type { PageOut, UserOut } from "@/api/nexuscore/model";
import { EditorBar, type WritingState } from "@/components/features/wiki/editor/editor-bar.tsx";
import { LeaveDialog } from "@/components/features/wiki/editor/leave-dialog.tsx";
import { PageHeading } from "@/components/features/wiki/editor/page-heading.tsx";
import { PublishPanel } from "@/components/features/wiki/editor/publish-panel.tsx";
import { StarterPages } from "@/components/features/wiki/editor/starter-pages.tsx";
import { WikiPlate } from "@/components/features/wiki/editor/wiki-plate.tsx";
import { ArticleColumns } from "@/components/features/wiki/page/article-columns.tsx";
import { WritingNotice } from "@/components/features/wiki/editor/writing-notice.tsx";
import { usePageWriting, type PageWriting } from "@/components/features/wiki/hooks/use-page-writing.ts";
import { useSavePage } from "@/components/features/wiki/hooks/use-save-page.ts";
import { useSlugCheck } from "@/components/features/wiki/hooks/use-slug-check.ts";
import { checkPage } from "@/components/features/wiki/lib/page-draft.ts";
import type { Starter } from "@/components/features/wiki/lib/starters.ts";
import { noteTextPlace, putTextBack } from "@/components/features/wiki/lib/steady-text.ts";
import { slugify } from "@/components/features/wiki/lib/slug.ts";
import type { PageDraft } from "@/components/features/wiki/schemas/page-draft.ts";
import { Button } from "@/components/ui/button.tsx";
import { useCoarsePointer } from "@/hooks/use-coarse-pointer.ts";
import { useR2UploadFile } from "@/hooks/use-r2-upload.ts";
import { getApiErrorMessage } from "@/lib/nexuscore-errors.ts";
import { IMAGE_TYPES } from "@/lib/images.ts";

interface WikiPageEditorProps {
    /** The page to change; null for a new one. */
    page: PageOut | null;
    /** The link a new page should get, when someone came from a page that doesn't exist yet. */
    wantedSlug?: string;
    writer: Pick<UserOut, "thorny_id">;
    isStaff: boolean;
}

function writingState(writing: PageWriting, { isSaving, hasFailed, isDraftSaved }: { isSaving: boolean; hasFailed: boolean; isDraftSaved: boolean }): WritingState {
    if (isSaving) return "saving";
    if (!writing.isDirty) return isDraftSaved ? "saved" : "untouched";
    if (!writing.canKeep) return "not-kept";
    if (hasFailed) return "failed";
    return writing.keptAt ? "kept" : "keeping";
}

/**
 * Where wiki pages are written, new ones and existing ones alike. It looks like
 * the page itself: the cover, title, summary, section and text are changed in
 * place, and the rest is in the Publish panel.
 */
export function WikiPageEditor({ page, wantedSlug = "", writer, isStaff }: WikiPageEditorProps) {
    const navigate = useNavigate();
    const isTouch = useCoarsePointer();
    const writing = usePageWriting(page, wantedSlug);
    const { draft, change, isDirty } = writing;
    const { save, isSaving } = useSavePage(page, writer.thorny_id);
    const { uploadFile, isUploading, progress } = useR2UploadFile();

    const [isPanelOpen, setPanelOpen] = useState(false);
    const [hasFailed, setHasFailed] = useState(false);
    const [isDraftSaved, setDraftSaved] = useState(false);
    const [brokenCover, setBrokenCover] = useState<string | null>(null);
    // The link follows the title until the writer, or the page they came from, chose one.
    const [hasOwnLink, setHasOwnLink] = useState(() => !!draft.slug && draft.slug !== slugify(draft.title));
    const titleRef = useRef<HTMLTextAreaElement>(null);
    const mayLeave = useRef(false);

    const isNew = !page;
    const isPublished = page?.published ?? false;
    const isProject = !!page?.project;
    const author = page && page.author.thorny_id !== writer.thorny_id ? (page.author.username ?? undefined) : undefined;
    const slugState = useSlugCheck(draft.slug, isNew && !isSaving);
    const isCoverBroken = !!draft.cover_image && draft.cover_image === brokenCover;
    const checks = checkPage({ draft, hasText: writing.hasText, bareHeadings: writing.bareHeadings, slug: isNew ? slugState : undefined, isCoverBroken });

    const blocker = useBlocker({
        // Following a link to a heading stays on the page.
        shouldBlockFn: ({ current, next }) => {
            const isSamePlace = current.pathname === next.pathname && current.routeId === next.routeId && "edit" in current.search === "edit" in next.search;
            return isDirty && !mayLeave.current && !isSamePlace;
        },
        enableBeforeUnload: () => isDirty && !mayLeave.current,
        withResolver: true,
    });

    useLayoutEffect(putTextBack, []);

    useEffect(() => {
        // On a phone the keyboard would cover half the page before anyone has seen it.
        if (isNew && !isTouch && !draft.title) titleRef.current?.focus();
        // Only on the way in.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const update = (patch: Partial<PageDraft>) => {
        const followsTitle = isNew && !hasOwnLink && patch.title !== undefined;
        change(followsTitle ? { ...patch, slug: slugify(patch.title!) } : patch);
    };

    const startWith = ({ category, content }: Starter) => {
        writing.startWith(content());
        if (!isPublished && !isProject) change({ category });
        // On a phone the keyboard would cover the layout before anyone has seen it.
        if (!isTouch) writing.editor?.tf.focus();
    };

    const close = () => {
        if (page) {
            // With unsaved writing the leave question comes first, and the page can still be scrolled by then.
            if (!isDirty) noteTextPlace();
            void navigate({ to: "/wiki/$slug", params: { slug: page.slug }, replace: true, resetScroll: false, viewTransition: true });
        }
        else void navigate({ to: "/wiki" });
    };

    const uploadCover = async (file: File) => {
        if (!IMAGE_TYPES.includes(file.type)) {
            toast.error("That file can't be a cover", { description: "Use a PNG, JPG, WebP or GIF image." });
            return;
        }
        try {
            const { url } = await uploadFile(file);
            change({ cover_image: url });
        } catch {
            toast.error("The cover didn't upload", { description: "Check your connection and try again." });
        }
    };

    /** Whether the page can be saved at all, draft or not. Says what is missing when it can't. */
    const canSave = (): boolean => {
        if (!draft.title.trim()) {
            toast.info("Give the page a title first");
            setPanelOpen(false);
            // After the panel has closed, which gives the focus back to its button.
            setTimeout(() => titleRef.current?.focus(), 250);
            return false;
        }
        if (isNew && (slugState === "taken" || slugState === "empty")) {
            setPanelOpen(true);
            return false;
        }
        if (isUploading) {
            toast.info("One moment, the cover is still uploading");
            return false;
        }
        return true;
    };

    const savePage = async (published: boolean) => {
        if (isSaving || !canSave()) return;
        const sent = { draft, content: structuredClone(writing.content()) };
        setHasFailed(false);
        try {
            const saved = await save({ ...sent, published });
            const staysHere = !published && !isProject;

            if (staysHere && page) {
                writing.markSaved(saved, sent);
                setDraftSaved(true);
                if (isPublished) {
                    setPanelOpen(false);
                    toast.success("The page is a draft again", { description: "You'll find it under My Drafts." });
                }
                return;
            }

            mayLeave.current = true;
            writing.finish();
            if (staysHere) toast.success("Draft saved", { description: "You'll find it under My Drafts." });
            else toast.success(published && !isPublished ? "Your page is published" : "Changes saved");
            if (published === isPublished) noteTextPlace();
            void navigate({
                to: "/wiki/$slug",
                params: { slug: saved.slug },
                search: staysHere ? { edit: true } : {},
                replace: true,
                resetScroll: published && !isPublished,
                viewTransition: true,
            });
        } catch (error) {
            setHasFailed(true);
            toast.error(published && !isPublished ? "The page didn't get published" : "The page didn't save", {
                description: getApiErrorMessage(error, "The wiki can't be reached. Your writing is still here, so try again in a moment."),
                duration: 10_000,
                action: { label: "Try again", onClick: () => void saveRef.current(published) },
            });
        }
    };
    const saveRef = useRef(savePage);
    saveRef.current = savePage;

    // Saves what the visible Save button saves, wherever the cursor is.
    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "s") return;
            event.preventDefault();
            if (isDirty) void saveRef.current(isPublished);
        };
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, [isDirty, isPublished]);

    const isPlainSave = isPublished || isProject;
    const leave = (discard: boolean) => {
        mayLeave.current = true;
        if (discard) writing.finish();
        if (blocker.next?.pathname === blocker.current?.pathname) noteTextPlace();
        blocker.proceed?.();
    };

    return (
        <div data-slot="wiki-page-editor" className="min-h-screen pb-24 [--editor-bar-height:3.5rem]">
            <EditorBar
                backLabel={page ? "Back to the page" : "Back to Chronicles"}
                onBack={close}
                state={writingState(writing, { isSaving, hasFailed, isDraftSaved })}
            >
                {!isPlainSave && (
                    <Button variant="outline" className="font-normal max-lg:h-10" disabled={isSaving || !isDirty} onClick={() => void savePage(false)}>
                        Save draft
                    </Button>
                )}
                <PublishPanel
                    open={isPanelOpen}
                    onOpenChange={setPanelOpen}
                    trigger={
                        isPlainSave ? (
                            <Button variant="outline" className="font-normal max-lg:h-10">
                                <SlidersHorizontalIcon />
                                Details
                            </Button>
                        ) : (
                            <Button className="font-normal max-lg:h-10">
                                Publish
                                <CaretDownIcon className="max-sm:hidden" />
                            </Button>
                        )
                    }
                    draft={draft}
                    onChange={update}
                    checks={checks}
                    link={
                        isNew
                            ? {
                                  state: slugState,
                                  onChange: (slug) => {
                                      setHasOwnLink(true);
                                      change({ slug });
                                  },
                              }
                            : undefined
                    }
                    author={author}
                    isPublished={isPublished}
                    isProject={isProject}
                    isSaving={isSaving}
                    onPublish={() => void savePage(true)}
                    onUnpublish={() => void savePage(false)}
                />
                {isPlainSave && (
                    <Button className="font-normal max-lg:h-10" disabled={isSaving || !isDirty} onClick={() => void savePage(isPublished)}>
                        <span className="sm:hidden">Save</span>
                        <span className="max-sm:hidden">Save changes</span>
                    </Button>
                )}
            </EditorBar>
            <WritingNotice writing={writing} lastEditor={page?.content.edited_by.username ?? undefined} />

            <PageHeading
                draft={draft}
                onChange={update}
                project={page?.project ?? null}
                isStaff={isStaff}
                access={isProject ? { locked: draft.locked, author, onOpen: () => setPanelOpen(true) } : undefined}
                titleRef={titleRef}
                isNew={isNew}
                onDone={() => writing.editor?.tf.focus({ edge: "startEditor" })}
                isCoverBroken={isCoverBroken}
                onCoverBroken={() => setBrokenCover(draft.cover_image)}
                upload={{ start: (file) => void uploadCover(file), isUploading, progress }}
            />

            <div className="px-4 md:px-8">
                <ArticleColumns page={page} content={writing.content()} isWriting>
                    <WikiPlate
                        editor={writing.editor}
                        slug={page?.slug ?? null}
                        placeholder="Start writing, or type / for headings, images and tables"
                        starters={writing.isBlank && <StarterPages isProject={isProject} onChoose={startWith} />}
                        onValueChange={writing.onTextChange}
                    />
                </ArticleColumns>
            </div>

            <LeaveDialog
                open={blocker.status === "blocked"}
                isKept={writing.canKeep}
                onStay={() => blocker.reset?.()}
                onLeave={() => leave(false)}
                onDiscard={() => leave(true)}
            />
        </div>
    );
}
