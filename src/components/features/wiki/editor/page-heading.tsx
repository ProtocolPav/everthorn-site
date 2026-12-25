import { useRef, useState } from "react";

import type { PageOut } from "@/api/nexuscore/model";
import { GrowingTextarea } from "@/components/common/growing-textarea.tsx";
import { CoverMenu } from "@/components/features/wiki/editor/cover-menu.tsx";
import { PageAccess } from "@/components/features/wiki/editor/page-access.tsx";
import { SectionMenu } from "@/components/features/wiki/editor/section-menu.tsx";
import { ArticleCover } from "@/components/features/wiki/page/article-cover.tsx";
import { CategoryTag, StatusTag } from "@/components/features/wiki/page-tags.tsx";
import { oneLine } from "@/components/features/wiki/lib/page-draft.ts";
import { SUMMARY_LIMIT, TITLE_LIMIT, type PageDraft } from "@/components/features/wiki/schemas/page-draft.ts";
import { useDebounce } from "@/hooks/use-debounce.ts";
import { cn } from "@/lib/utils.ts";

/** Lines up with the text below it, with room around the words to show where they can be typed. */
const FIELD = "-mx-2 rounded-md transition-colors hover:bg-foreground/5 focus-within:bg-foreground/5";

/** How much room is left, once there isn't much. Only while writing in its field (`group/field`). */
function RoomLeft({ text, limit }: { text: string; limit: number }) {
    const left = limit - text.length;
    if (left > limit / 5) return null;
    return <p className="mt-1 hidden text-xs text-muted-foreground tabular-nums group-focus-within/field:block">{left > 0 ? `Room for ${left} more` : "That's as long as it can be"}</p>;
}

interface PageHeadingProps {
    draft: PageDraft;
    onChange: (patch: Partial<PageDraft>) => void;
    project: PageOut["project"];
    isStaff: boolean;
    /** Who can edit the page, for a project's page. */
    access?: React.ComponentProps<typeof PageAccess>;
    titleRef: React.Ref<HTMLTextAreaElement>;
    isNew: boolean;
    /** Enter in the summary goes on to the text. */
    onDone: () => void;
    isCoverBroken: boolean;
    onCoverBroken: () => void;
    upload: { start: (file: File) => void; isUploading: boolean; progress: number };
}

/** The top of a wiki page as readers see it (`WikiArticleHeader`), with everything on it ready to change. */
export function PageHeading({ draft, onChange, project, isStaff, access, titleRef, isNew, onDone, isCoverBroken, onCoverBroken, upload }: PageHeadingProps) {
    const summaryRef = useRef<HTMLTextAreaElement>(null);
    const [isDropping, setIsDropping] = useState(false);
    // The painted cover comes from the link. Painting it again for every letter would flicker.
    const paintedFor = useDebounce(draft.slug || "new-page", 600);

    const goOn = (next: () => void) => (event: React.KeyboardEvent) => {
        if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
        event.preventDefault();
        next();
    };

    return (
        // Under the editor's bar as well as the site header, so everything is where it is for readers.
        <header className="relative mt-[calc(-1*(var(--navbar-space)+var(--editor-bar-height)))]">
            <div
                className="relative"
                onDragOver={(event) => {
                    event.preventDefault();
                    setIsDropping(true);
                }}
                onDragLeave={() => setIsDropping(false)}
                onDrop={(event) => {
                    event.preventDefault();
                    setIsDropping(false);
                    const file = event.dataTransfer.files[0];
                    if (file) upload.start(file);
                }}
            >
                <ArticleCover
                    image={isCoverBroken ? null : draft.cover_image}
                    slug={paintedFor}
                    category={draft.category}
                    onError={onCoverBroken}
                />
                {isDropping && (
                    <div className="pointer-events-none absolute inset-x-3 top-[calc(var(--navbar-space)+var(--editor-bar-height)+0.75rem)] bottom-3 grid place-items-center rounded-xl border-2 border-dashed border-foreground/60 bg-background/70 text-sm">
                        Drop it here for the cover
                    </div>
                )}
                <div className="absolute inset-x-4 top-[calc(var(--navbar-space)+var(--editor-bar-height)+0.75rem)] md:inset-x-8">
                    <div className="mx-auto flex max-w-5xl justify-end">
                        <CoverMenu
                            cover={draft.cover_image}
                            onChange={(cover_image) => onChange({ cover_image })}
                            onUpload={upload.start}
                            isUploading={upload.isUploading}
                            progress={upload.progress}
                        />
                    </div>
                </div>
            </div>

            <div className="relative z-10 -mt-20 px-4 md:-mt-28 md:px-8">
                {/* From `lg` up readers find the author beside the text, so there is no byline to leave room for. */}
                <div className={cn("mx-auto max-w-5xl pt-10 pb-8", !project && "lg:pb-3")}>
                    <div className="-mt-1 mb-3 flex min-h-7 flex-wrap content-center items-center gap-2">
                        {project ? (
                            <>
                                <CategoryTag category={draft.category} />
                                <StatusTag status={project.status} />
                            </>
                        ) : (
                            <SectionMenu category={draft.category} isStaff={isStaff} onChange={(category) => onChange({ category })} />
                        )}
                    </div>
                    <div className="group/field">
                        <GrowingTextarea
                            ref={titleRef}
                            aria-label="Title"
                            placeholder={isNew ? "Name your page" : "Title"}
                            maxLength={TITLE_LIMIT}
                            enterKeyHint="next"
                            value={draft.title}
                            onChange={(event) => onChange({ title: oneLine(event.target.value) })}
                            onKeyDown={goOn(() => summaryRef.current?.focus())}
                            className={cn(FIELD, "font-almendra text-3xl leading-tight font-normal tracking-tight [word-spacing:0.1em] md:text-5xl lg:text-6xl")}
                        />
                        <RoomLeft text={draft.title} limit={TITLE_LIMIT} />
                    </div>
                    <div className="group/field">
                        <GrowingTextarea
                            ref={summaryRef}
                            aria-label="Summary"
                            placeholder="Sum it up in a line or two"
                            maxLength={SUMMARY_LIMIT}
                            enterKeyHint="next"
                            value={draft.summary}
                            onChange={(event) => onChange({ summary: oneLine(event.target.value) })}
                            onKeyDown={goOn(onDone)}
                            className={cn(FIELD, "mt-3.5 max-w-2xl py-0.5 text-base leading-relaxed text-muted-foreground focus-within:text-foreground md:text-lg")}
                        />
                        <RoomLeft text={draft.summary} limit={SUMMARY_LIMIT} />
                    </div>
                    {access && <PageAccess {...access} />}
                </div>
            </div>
        </header>
    );
}
