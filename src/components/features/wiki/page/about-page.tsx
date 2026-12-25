import type { PageOut } from "@/api/nexuscore/model";
import { DiscordAvatar, displayName } from "@/components/features/wiki/page-people.tsx";
import { WikiArticleTags } from "@/components/features/wiki/page/article-tags.tsx";
import { LastEdit, onDay } from "@/components/features/wiki/page/last-edit.tsx";

/** Who wrote the page and when, who changed it last, and its tags. */
export function AboutPage({ article }: { article: PageOut }) {
    return (
        <section data-slot="about-page" className="flex flex-col gap-3 text-sm">
            <h2 className="font-almendra text-xl leading-tight font-normal [word-spacing:0.1em]">About this page</h2>
            <div className="flex items-center gap-3">
                <DiscordAvatar user={article.author} />
                <p className="min-w-0 leading-snug">
                    <span className="block truncate">{displayName(article.author)}</span>
                    <span className="text-[13px] text-muted-foreground">Wrote it {onDay(article.created_at)}</span>
                </p>
            </div>
            <LastEdit article={article} className="pl-1" />
            <WikiArticleTags tags={article.tags} className="mt-1" />
        </section>
    );
}
