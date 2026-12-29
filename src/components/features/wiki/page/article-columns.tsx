import type { PageOut, ProjectOut } from "@/api/nexuscore/model";
import { hasOwnContents, pageContents } from "@/components/features/wiki/lib/contents.ts";
import { AboutPage } from "@/components/features/wiki/page/about-page.tsx";
import { FoldedContents, PageContents } from "@/components/features/wiki/page/contents.tsx";
import { ProjectPanel, ProjectPeek } from "@/components/features/wiki/page/project-panel.tsx";
import { cn } from "@/lib/utils.ts";

/** Fewer headings than this can be found without a list. */
const MIN_HEADINGS = 2;

function isProjectPage(page: PageOut | null): page is PageOut & { project: ProjectOut } {
    return !!page?.project;
}

interface ArticleColumnsProps {
    /** Null for a page that is still being written for the first time. */
    page: PageOut | null;
    /** The page's text, for the list of its headings. */
    content: unknown;
    /** Leaves room for the formatting toolbar, which goes across both columns. */
    isWriting?: boolean;
    children: React.ReactNode;
}

/**
 * A wiki page's text with a column beside it: the project it's about, its
 * contents and who wrote it. Reading and writing share it, so the text is in the
 * same place in both. Below `lg` there's one column, with the project and the
 * contents folded up above the text.
 */
export function ArticleColumns({ page, content, isWriting = false, children }: ArticleColumnsProps) {
    const items = pageContents(content);
    const hasContents = items.length >= MIN_HEADINGS;
    const project = isProjectPage(page) ? page : null;

    return (
        <div className="mx-auto grid max-w-5xl lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-14">
            <div className="min-w-0">
                {/* The key closes it when one of its links opens another project */}
                {project && <ProjectPeek key={project.slug} article={project} className="mb-3 lg:hidden" />}
                {/* Not when the writer put them in the text already */}
                {hasContents && !hasOwnContents(content) && <FoldedContents items={items} className="mb-3 lg:hidden" />}
                {children}
            </div>
            <aside className={cn("max-lg:hidden", isWriting && "mt-[59px]")}>
                {project && (
                    <div className="pt-4 pb-4">
                        <ProjectPanel key={project.slug} article={project} />
                    </div>
                )}
                {/* The project's panel can be taller than the screen, so only what comes after it stays in view */}
                <div
                    className={cn(
                        "sticky top-(--side-top) flex max-h-[calc(100dvh-var(--side-top)-1.5rem)] flex-col gap-8 overflow-y-auto pt-4 pb-1",
                        isWriting
                            ? "[--side-top:calc(var(--navbar-height)+var(--editor-bar-height)+3.75rem)]"
                            : "[--side-top:calc(var(--navbar-height)+1.5rem)]",
                    )}
                >
                    {hasContents && <PageContents items={items} />}
                    {page && !project && !isWriting && <AboutPage article={page} />}
                </div>
            </aside>
        </div>
    );
}
