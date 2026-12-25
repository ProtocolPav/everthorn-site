import source from "../../../../../docs/guidelines.md?raw";
import { cn } from "@/lib/utils.ts";
import { CHAPTERS } from "../config/chapters";
import { JumpLink } from "../jump-link";
import { type ExplainedChapter, readExplained } from "../lib/read-explained";
import { Blocks } from "./markdown";

/** Leaves room for the header when a link leads here. */
const SCROLL_ROOM = "scroll-mt-24 outline-none";

const { title, intro, chapters } = readExplained(source);

/** A chapter with the icon and colour it has on the Guidelines page, found by its name. */
function Chapter({ id, title, blocks, topics }: ExplainedChapter) {
    const { icon: ChapterIcon, tone } = CHAPTERS.find(({ label }) => label === title)!;

    return (
        <section id={id} tabIndex={-1} aria-labelledby={`${id}-title`} className={cn(SCROLL_ROOM, tone, "mt-16 md:mt-20")}>
            <header className="flex items-center gap-3 border-b-3 border-(--tone) pb-3 md:gap-4">
                <ChapterIcon aria-hidden weight="duotone" className="size-9 shrink-0 text-(--tone) md:size-10" />
                <h2 id={`${id}-title`} className="font-minecraft-ten text-2xl leading-[1.1] tracking-normal text-balance text-foreground md:text-[32px]">
                    {title}
                </h2>
            </header>
            {blocks.length > 0 && (
                <div className="mt-5 grid gap-4">
                    <Blocks tokens={blocks} />
                </div>
            )}
            {topics.map((topic) => (
                <section key={topic.id} id={topic.id} tabIndex={-1} aria-labelledby={`${topic.id}-title`} className={cn(SCROLL_ROOM, "mt-9")}>
                    <h3 id={`${topic.id}-title`} className="text-xl leading-snug font-bold tracking-normal text-foreground md:text-[22px]">
                        {topic.title}
                    </h3>
                    <div className="mt-2 grid gap-4">
                        <Blocks tokens={topic.blocks} />
                    </div>
                </section>
            ))}
        </section>
    );
}

/** docs/guidelines.md as a page: the reasons behind the Guidelines, to read in peace (docs/design/public.md). */
export function ExplainedPage() {
    return (
        <main
            data-slot="guidelines-explained"
            className="mx-auto grid max-w-[1184px] gap-x-16 px-[clamp(16px,3vw,32px)] pt-10 pb-20 lg:grid-cols-[17rem_minmax(0,1fr)] lg:pt-16"
        >
            <div className="max-w-[68ch] text-[17px] leading-[1.65] text-foreground/80 lg:col-start-2 [&_li]:leading-[1.65] [&_p]:text-[length:inherit] [&_p]:leading-[inherit]">
                <h1 className="font-minecraft-ten text-[clamp(2.125rem,1.2rem+4vw,3.75rem)] leading-[1.02] tracking-normal text-balance text-foreground">{title}</h1>
                <div className="mt-6 grid gap-4 [--tone:var(--foreground)]">
                    <Blocks tokens={intro} />
                </div>
            </div>
            <nav aria-label="Chapters" className="mt-10 self-start max-lg:rounded-xl max-lg:bg-row max-lg:p-2 lg:sticky lg:top-[calc(var(--navbar-height)+2.5rem)] lg:row-span-2 lg:row-start-1 lg:mt-0">
                <ul>
                    {chapters.map(({ id, title }) => {
                        const { icon: ChapterIcon, tone } = CHAPTERS.find(({ label }) => label === title)!;
                        return (
                            <li key={id}>
                                <JumpLink
                                    to={id}
                                    className={cn(
                                        tone,
                                        "flex items-center gap-3 rounded-md px-2.5 py-2.5 text-base leading-tight text-foreground/80 outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-foreground/70 lg:py-2",
                                    )}
                                >
                                    <ChapterIcon aria-hidden weight="duotone" className="size-5.5 shrink-0 text-(--tone)" />
                                    {title}
                                </JumpLink>
                            </li>
                        );
                    })}
                </ul>
            </nav>
            <div className="max-w-[68ch] text-[17px] leading-[1.65] text-foreground/80 lg:col-start-2 [&_li]:leading-[1.65] [&_p]:text-[length:inherit] [&_p]:leading-[inherit]">
                {chapters.map((chapter) => (
                    <Chapter key={chapter.id} {...chapter} />
                ))}
            </div>
        </main>
    );
}
