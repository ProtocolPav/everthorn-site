import { formatDate, isToday } from "date-fns";
import { PencilSimpleIcon } from "@phosphor-icons/react";

import type { PageOut } from "@/api/nexuscore/model";
import { DiscordAvatar, displayName } from "@/components/features/wiki/page-people.tsx";
import { WikiArticleTags } from "@/components/features/wiki/page/article-tags.tsx";

const day = (date: string) => (isToday(date) ? "today" : `on ${formatDate(date, "d MMM, y")}`);

/** Who wrote the page and when, who changed it last, and its tags. */
export function AboutPage({ article }: { article: PageOut }) {
    const editor = article.content.edited_by;
    const isOwnEdit = editor.thorny_id === article.author.thorny_id;

    return (
        <section data-slot="about-page" className="flex flex-col gap-3 text-sm">
            <h2 className="font-almendra text-xl leading-tight font-normal [word-spacing:0.1em]">About this page</h2>
            <div className="flex items-center gap-3">
                <DiscordAvatar user={article.author} />
                <p className="min-w-0 leading-snug">
                    <span className="block truncate">{displayName(article.author)}</span>
                    <span className="text-[13px] text-muted-foreground">Wrote it {day(article.created_at)}</span>
                </p>
            </div>
            {article.updated_at !== article.created_at && (
                <p className="flex items-start gap-3 text-[13px] text-muted-foreground">
                    <PencilSimpleIcon weight="duotone" className="mx-1 mt-0.5 size-4 shrink-0" />
                    <span className="min-w-0 break-words">
                        Edited {isOwnEdit ? "" : `by ${displayName(editor)} `}
                        {day(article.updated_at)}
                    </span>
                </p>
            )}
            <WikiArticleTags tags={article.tags} className="mt-1" />
        </section>
    );
}
