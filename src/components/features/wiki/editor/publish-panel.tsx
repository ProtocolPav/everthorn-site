import { useId } from "react";
import { CheckCircleIcon, CircleIcon, InfoIcon, LockIcon, UsersThreeIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";

import { TagsInput } from "@/components/common/tags-input.tsx";
import { EditorPanel, PanelPart } from "@/components/features/wiki/editor/panel.tsx";
import { tagsForSection } from "@/components/features/wiki/lib/browse-pages.ts";
import { wikiCatalogueQuery } from "@/components/features/wiki/lib/catalogue.ts";
import type { PageCheck, SlugState } from "@/components/features/wiki/lib/page-draft.ts";
import { nextSlug, slugify, typedSlug } from "@/components/features/wiki/lib/slug.ts";
import { MAX_TAGS, type PageDraft } from "@/components/features/wiki/schemas/page-draft.ts";
import { Button } from "@/components/ui/button.tsx";
import { cn } from "@/lib/utils.ts";

const CHECK_ICONS = {
    done: { icon: CheckCircleIcon, colour: "text-emerald-700 dark:text-emerald-300" },
    todo: { icon: CircleIcon, colour: "text-amber-700 dark:text-amber-300" },
    tip: { icon: InfoIcon, colour: "text-muted-foreground" },
};

/** What is ready, what still has to be done, and what would be nice. */
function PageChecks({ checks }: { checks: PageCheck[] }) {
    return (
        <ul className="space-y-2 text-sm">
            {checks.map(({ id, state, text }) => {
                const { icon: Icon, colour } = CHECK_ICONS[state];
                return (
                    <li key={id} className="flex items-start gap-2.5">
                        <Icon weight={state === "done" ? "fill" : "bold"} className={cn("mt-px size-4.5 shrink-0", colour)} />
                        <span className={state === "tip" ? "text-muted-foreground" : undefined}>
                            {text}
                            {state === "todo" && <span className="sr-only"> (needed before publishing)</span>}
                        </span>
                    </li>
                );
            })}
        </ul>
    );
}

/** The link of a new page. It follows the title until someone types their own. */
function PageLinkField({ slug, state, onChange }: { slug: string; state: SlugState; onChange: (slug: string) => void }) {
    const id = useId();
    const isTaken = state === "taken";

    return (
        <PanelPart title="Page link">
            <div
                className={cn(
                    "flex h-9 items-center rounded-md border bg-transparent px-3 text-sm transition-[color,box-shadow] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50 max-lg:h-11 max-md:text-base dark:bg-input/30",
                    isTaken && "border-destructive",
                )}
            >
                <span className="shrink-0 text-muted-foreground max-sm:hidden">everthorn.net</span>
                <span className="shrink-0 text-muted-foreground">/wiki/</span>
                <input
                    aria-label="Page link"
                    aria-invalid={isTaken}
                    aria-describedby={isTaken ? id : undefined}
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    value={slug}
                    onChange={(event) => onChange(typedSlug(event.target.value))}
                    onBlur={() => onChange(slugify(slug))}
                    className="min-w-0 flex-1 bg-transparent outline-none"
                />
            </div>
            {isTaken && (
                <div id={id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px]">
                    <span className="text-destructive">
                        There's already a page here.{" "}
                        <a href={`/wiki/${slug}`} target="_blank" rel="noreferrer" className="underline underline-offset-4">
                            Have a look
                        </a>
                    </span>
                    <Button variant="outline" size="sm" className="font-normal max-lg:h-9" onClick={() => onChange(nextSlug(slug))}>
                        Use {nextSlug(slug)}
                    </Button>
                </div>
            )}
        </PanelPart>
    );
}

/** The page's tags, offering the ones other pages use so the wiki doesn't end up with three spellings of one tag. */
function TagsField({ tags, category, onChange }: { tags: string[]; category: string; onChange: (tags: string[]) => void }) {
    const { data: pages } = useQuery(wikiCatalogueQuery());

    return (
        <PanelPart title="Tags">
            <TagsInput
                plain
                inlineSuggestions
                suggestions={pages ? tagsForSection(pages, category) : []}
                suggestionsLabel="Used on other pages"
                defaultTags={tags}
                maxTags={MAX_TAGS}
                onChange={(next) => onChange(next.map((tag) => tag.label))}
                className="bg-transparent dark:bg-input/30"
            />
        </PanelPart>
    );
}

/** Whether every member can edit the page, or only its author and staff. */
function WhoCanEdit({ locked, author, isProject, onChange }: { locked: boolean; /** Undefined for the author themselves. */ author?: string; isProject: boolean; onChange: (locked: boolean) => void }) {
    const options = [
        { isLocked: false, label: "All members", icon: UsersThreeIcon },
        { isLocked: true, label: author ? `${author} and staff` : "Me and staff", icon: LockIcon },
    ];

    return (
        <PanelPart title="Who can edit">
            <div role="radiogroup" aria-label="Who can edit" className="flex gap-1 rounded-lg bg-row p-1">
                {options.map(({ isLocked, label, icon: Icon }) => (
                    <label
                        key={label}
                        className={cn(
                            "flex h-9 min-w-0 flex-auto cursor-pointer items-center justify-center gap-2 rounded-md px-2 text-sm transition-colors has-focus-visible:ring-2 has-focus-visible:ring-ring/60 max-lg:h-10",
                            locked === isLocked ? "bg-background shadow-xs dark:bg-input" : "text-muted-foreground hover:text-foreground",
                        )}
                    >
                        <input type="radio" name="who-can-edit" className="sr-only" checked={locked === isLocked} onChange={() => onChange(isLocked)} />
                        <Icon className="size-4 shrink-0" />
                        <span className="truncate">{label}</span>
                    </label>
                ))}
            </div>
            {isProject && <p className="text-[13px] text-muted-foreground">Every page starts out open to all members, a project's page too.</p>}
        </PanelPart>
    );
}

interface PublishPanelProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    trigger: React.ReactElement;
    draft: PageDraft;
    onChange: (patch: Partial<PageDraft>) => void;
    checks: PageCheck[];
    /** Only for a new page. */
    link?: { state: SlugState; onChange: (slug: string) => void };
    /** The page's author, when that is someone else. */
    author?: string;
    /** Whether readers can see the page already. */
    isPublished: boolean;
    /** A project's page goes public with the project, so nobody publishes it by hand. */
    isProject: boolean;
    isSaving: boolean;
    onPublish: () => void;
    onUnpublish: () => void;
}

/** The last look before publishing, and later the place for a page's tags and rights. */
export function PublishPanel({
    open,
    onOpenChange,
    trigger,
    draft,
    onChange,
    checks,
    link,
    author,
    isPublished,
    isProject,
    isSaving,
    onPublish,
    onUnpublish,
}: PublishPanelProps) {
    const canPublish = !isPublished && !isProject;
    const isReady = checks.every(({ state }) => state !== "todo") && link?.state !== "checking";

    return (
        <EditorPanel
            title={canPublish ? "Ready to publish?" : "Page details"}
            open={open}
            onOpenChange={onOpenChange}
            trigger={trigger}
            footer={
                canPublish && (
                    <Button className="h-10 w-full font-normal max-lg:h-11" disabled={!isReady || isSaving} onClick={onPublish}>
                        {isSaving ? "Publishing" : "Publish page"}
                    </Button>
                )
            }
        >
            {canPublish && <PageChecks checks={checks} />}
            {link && draft.title.trim() && <PageLinkField slug={draft.slug} state={link.state} onChange={link.onChange} />}
            <TagsField tags={draft.tags} category={draft.category} onChange={(tags) => onChange({ tags })} />
            <WhoCanEdit locked={draft.locked} author={author} isProject={isProject} onChange={(locked) => onChange({ locked })} />
            {isProject && !isPublished && (
                <p className="flex gap-2.5 text-sm text-muted-foreground">
                    <InfoIcon weight="bold" className="mt-px size-4.5 shrink-0" />
                    This page goes public when the project is approved.
                </p>
            )}
            {isPublished && !isProject && (
                <Button variant="ghost" className="-ml-3 font-normal text-muted-foreground max-lg:h-11" disabled={isSaving} onClick={onUnpublish}>
                    <WarningCircleIcon />
                    Turn back into a draft
                </Button>
            )}
        </EditorPanel>
    );
}
